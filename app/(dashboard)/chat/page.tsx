'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { chatApi, docsApi, type Document, type Source } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import {
  Send, Bot, User, FileText, ChevronDown, ChevronUp,
  Sparkles, BookOpen, MessageSquare, AlertCircle, Paperclip
} from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  showSources?: boolean
}

function SourceCard({ source }: { source: Source }) {
  return (
    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-background/60 border border-border/50 hover:border-neon/20 transition-colors">
      <FileText className="h-3.5 w-3.5 text-neon flex-shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-foreground/80 truncate">{source.document_name}</p>
        {source.page_no > 0 && (
          <p className="text-[10px] text-muted-foreground">Sayfa {source.page_no}</p>
        )}
        {source.excerpt && (
          <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
            {source.excerpt}
          </p>
        )}
      </div>
    </div>
  )
}

function MessageBubble({ msg, onToggleSources }: { msg: Message; onToggleSources: (id: string) => void }) {
  const isUser = msg.role === 'user'
  return (
    <div className={cn('flex gap-3 group', isUser && 'flex-row-reverse')}>
      <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
        <AvatarFallback className={cn(
          'text-[10px]',
          isUser ? 'bg-secondary text-muted-foreground' : 'bg-neon/10 text-neon border border-neon/20'
        )}>
          {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
        </AvatarFallback>
      </Avatar>
      <div className={cn('flex-1 max-w-[85%] space-y-2', isUser && 'items-end flex flex-col')}>
        <div className={cn(
          'rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
          isUser
            ? 'bg-neon text-black font-medium rounded-tr-sm'
            : 'bg-card border border-border rounded-tl-sm text-foreground'
        )}>
          <p className="whitespace-pre-wrap">{msg.content}</p>
        </div>
        {msg.sources && msg.sources.length > 0 && (
          <div className="space-y-1.5 w-full">
            <button
              onClick={() => onToggleSources(msg.id)}
              className="flex items-center gap-1.5 text-[11px] text-neon/70 hover:text-neon transition-colors"
            >
              <BookOpen className="h-3 w-3" />
              <span>{msg.sources.length} kaynak</span>
              {msg.showSources ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>
            {msg.showSources && (
              <div className="grid grid-cols-1 gap-1.5">
                {msg.sources.map((s, i) => <SourceCard key={i} source={s} />)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <Avatar className="h-7 w-7 flex-shrink-0 mt-0.5">
        <AvatarFallback className="bg-neon/10 text-neon border border-neon/20 text-[10px]">
          <Bot className="h-3.5 w-3.5" />
        </AvatarFallback>
      </Avatar>
      <div className="bg-card border border-border rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex gap-1.5 items-center h-4">
          {[0, 150, 300].map(d => (
            <div key={d} className="h-1.5 w-1.5 rounded-full bg-neon/60 animate-bounce" style={{ animationDelay: `${d}ms` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [docs, setDocs] = useState<Document[]>([])
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null)
  const [docsLoading, setDocsLoading] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    docsApi.list()
      .then(d => { setDocs(d.filter(doc => doc.status === 'ready')); setDocsLoading(false) })
      .catch(() => setDocsLoading(false))
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const toggleSources = useCallback((id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, showSources: !m.showSources } : m))
  }, [])

  async function handleSend() {
    if (!input.trim() || loading) return
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input.trim() }
    const msgText = input.trim()
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    // Create placeholder AI message for streaming
    const aiId = (Date.now() + 1).toString()
    setMessages(prev => [...prev, { id: aiId, role: 'assistant', content: '' }])

    try {
      let accumulated = ''
      const docIds = selectedDoc ? [selectedDoc] : undefined
      for await (const chunk of chatApi.stream(msgText, docIds)) {
        if (chunk.error) throw new Error(chunk.error)
        if (chunk.token) {
          accumulated += chunk.token
          setMessages(prev => prev.map(m => m.id === aiId ? { ...m, content: accumulated } : m))
        }
        if (chunk.done) {
          setMessages(prev => prev.map(m => m.id === aiId
            ? { ...m, content: accumulated || 'Cevap alınamadı.', sources: chunk.sources, showSources: false }
            : m
          ))
          break
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Yanıt alınamadı')
      setMessages(prev => prev.map(m => m.id === aiId
        ? { ...m, content: 'Üzgünüm, bir hata oluştu. Lütfen tekrar dene.' }
        : m
      ))
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const readyDocs = docs.filter(d => d.status === 'ready')

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-neon" />
          <span className="font-semibold text-sm">Sohbet</span>
        </div>
        {/* Document selector pills */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Kaynak:</span>
          <div className="flex gap-1 flex-wrap max-w-md">
            <button
              onClick={() => setSelectedDoc(null)}
              className={cn(
                'px-2.5 py-1 rounded-full text-xs transition-all border',
                !selectedDoc
                  ? 'bg-neon/10 border-neon/30 text-neon font-medium'
                  : 'border-border text-muted-foreground hover:border-border/80 hover:text-foreground'
              )}
            >
              Tümü
            </button>
            {docsLoading
              ? [1, 2].map(i => <Skeleton key={i} className="h-6 w-20 rounded-full" />)
              : readyDocs.map(doc => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoc(selectedDoc === doc.id ? null : doc.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs transition-all border max-w-[140px] truncate',
                    selectedDoc === doc.id
                      ? 'bg-neon/10 border-neon/30 text-neon font-medium'
                      : 'border-border text-muted-foreground hover:border-border/80 hover:text-foreground'
                  )}
                  title={doc.filename}
                >
                  {doc.filename}
                </button>
              ))}
          </div>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-6">
        <div className="py-6 space-y-5 max-w-3xl mx-auto">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-neon/10 border border-neon/20 flex items-center justify-center">
                <Sparkles className="h-7 w-7 text-neon" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-bold">Nasıl yardımcı olabilirim?</h2>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Ders notlarından soru sor, konuları özetle, sınava hazırlan.
                </p>
              </div>
              {readyDocs.length === 0 && !docsLoading && (
                <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-yellow-500/20 bg-yellow-500/5 text-yellow-500/80">
                  <AlertCircle className="h-4 w-4 flex-shrink-0" />
                  <p className="text-xs">Henüz belge yüklemedin. <a href="/documents" className="underline">Belge ekle →</a></p>
                </div>
              )}
              {/* Starter prompts */}
              {readyDocs.length > 0 && (
                <div className="grid grid-cols-2 gap-2 w-full max-w-md">
                  {[
                    'Bu notlardaki ana konuları listele',
                    'Sınava çıkabilecek kritik noktalar neler?',
                    'Bana kısa bir özet yaz',
                    'En zor kavramları açıkla',
                  ].map(p => (
                    <button
                      key={p}
                      onClick={() => { setInput(p); }}
                      className="px-3 py-2.5 text-xs text-left rounded-xl border border-border bg-card hover:border-neon/20 hover:bg-neon/5 transition-all text-muted-foreground hover:text-foreground"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {messages.map(msg => (
            <MessageBubble key={msg.id} msg={msg} onToggleSources={toggleSources} />
          ))}
          {loading && messages[messages.length - 1]?.role === 'user' && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="px-6 py-4 border-t border-border">
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-end gap-2 bg-card border border-border rounded-2xl px-4 py-3 focus-within:border-neon/30 transition-colors">
            <Textarea
              placeholder={readyDocs.length > 0 ? 'Ders notlarından bir şey sor...' : 'Önce belge yükle...'}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              rows={1}
              className="flex-1 min-h-0 border-0 bg-transparent shadow-none resize-none focus-visible:ring-0 p-0 text-sm placeholder:text-muted-foreground/50"
            />
            <Button
              onClick={handleSend}
              disabled={!input.trim() || loading}
              size="icon"
              variant="neon"
              className="h-7 w-7 rounded-xl flex-shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground/40 text-center mt-1.5">
            Enter gönderir · Shift+Enter yeni satır
          </p>
        </div>
      </div>
    </div>
  )
}
