const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('eddie_token')
}

export function setToken(token: string) {
  localStorage.setItem('eddie_token', token)
}

export function clearToken() {
  localStorage.removeItem('eddie_token')
  localStorage.removeItem('eddie_user')
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  }
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'API Error')
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

// ─── Auth ─────────────────────────────────────────────────────────────────

export type User = { id: string; email: string; username: string; created_at: string }
export type AuthResponse = { access_token: string; token_type: string; user: User }

export const authApi = {
  register: (email: string, username: string, password: string) =>
    apiFetch<AuthResponse>('/api/v1/auth/register', { method: 'POST', body: JSON.stringify({ email, username, password }) }),
  login: (email: string, password: string) =>
    apiFetch<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => apiFetch<User>('/api/v1/auth/me'),
  updateProfile: (data: { username?: string; email?: string; current_password?: string; new_password?: string }) =>
    apiFetch<User>('/api/v1/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
}

// ─── Documents ────────────────────────────────────────────────────────────

export type Document = {
  id: string; filename: string; original_name: string
  file_type: string; page_count: number; chunk_count: number
  status: 'processing' | 'ready' | 'error' | 'pending'; created_at: string
}

export const docsApi = {
  list: () => apiFetch<Document[]>('/api/v1/ingest/'),
  upload: async (file: File): Promise<Document> => {
    const token = getToken()
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`${API_BASE}/api/v1/ingest/`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || 'Upload failed') }
    return res.json()
  },
  delete: (id: string) => apiFetch<void>(`/api/v1/ingest/${id}`, { method: 'DELETE' }),
}

// ─── Chat ─────────────────────────────────────────────────────────────────

export type Source = {
  doc_id: string; document_name: string; page_no: number; chunk_id: string; excerpt: string
  // aliases for convenience in components
  filename?: string; content_preview?: string
}
export type ChatResponse = { answer: string; sources: Source[]; model: string }

export const chatApi = {
  send: (message: string, documentId?: string) =>
    apiFetch<ChatResponse>('/api/v1/chat/', {
      method: 'POST',
      body: JSON.stringify({ message, document_ids: documentId ? [documentId] : undefined }),
    }),
  stream: async function* (message: string, documentIds?: string[]): AsyncGenerator<{ token?: string; done: boolean; sources?: Source[]; model?: string; error?: string }> {
    const token = getToken()
    const res = await fetch(`${API_BASE}/api/v1/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message, document_ids: documentIds }),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }))
      throw new Error(err.detail || 'Stream error')
    }
    const reader = res.body!.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try { yield JSON.parse(line.slice(6)) } catch {}
        }
      }
    }
  },
}

// ─── Quiz ─────────────────────────────────────────────────────────────────

export type QuizQuestion = {
  question: string; options: string[] | null; correct_answer: string
  source_chunk_id: string; source_excerpt: string
  // computed helper
  correct_answer_index?: number
}
export type QuizAttempt = {
  id: string; document_id: string | null; questions: QuizQuestion[]
  score: number | null; total: number; completed: boolean; created_at: string
}

export const quizApi = {
  generate: (document_id: string, num_questions = 5, question_type = 'multiple_choice') =>
    apiFetch<QuizAttempt>('/api/v1/quiz/generate', { method: 'POST', body: JSON.stringify({ document_id, num_questions, question_type }) }),
  list: () => apiFetch<QuizAttempt[]>('/api/v1/quiz/'),
  get: (id: string) => apiFetch<QuizAttempt>(`/api/v1/quiz/${id}`),
  submit: (id: string, answers: Record<string, string>) =>
    apiFetch<QuizAttempt>(`/api/v1/quiz/${id}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }),
}

// ─── Graph ────────────────────────────────────────────────────────────────

export type GraphNode = { id: string; label: string; node_type: string }
export type GraphEdge = { id: string; source: string; target: string; relation: string
  // aliases
  source_id?: string; target_id?: string
}
export type GraphData = { nodes: GraphNode[]; edges: GraphEdge[]; document_id: string }

export const graphApi = {
  build: (docId: string) => apiFetch<{ message: string }>(`/api/v1/graph/${docId}/build`, { method: 'POST' }),
  get: (docId: string) => apiFetch<GraphData>(`/api/v1/graph/${docId}`),
}

// ─── Status ───────────────────────────────────────────────────────────────

export const statusApi = {
  get: () => apiFetch<{ api: string; ollama: any; model: string; embedding_model: string }>('/api/v1/status'),
}
