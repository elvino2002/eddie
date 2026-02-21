'use client'
import { useState, useRef, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { docsApi, type Document } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  Upload, FileText, FileType, File,
  Loader2, CheckCircle2, Clock, AlertCircle,
  FolderOpen, RefreshCw, Layers, Hash
} from 'lucide-react'

function getFileIcon(type: string) {
  if (type === 'pdf') return <FileType className="h-4 w-4 text-red-400" />
  if (type === 'docx') return <FileText className="h-4 w-4 text-blue-400" />
  return <File className="h-4 w-4 text-muted-foreground" />
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'ready') return <Badge variant="success" className="gap-1"><CheckCircle2 className="h-3 w-3" />Hazır</Badge>
  if (status === 'processing') return <Badge variant="processing" className="gap-1"><Loader2 className="h-3 w-3 animate-spin" />İşleniyor</Badge>
  if (status === 'error') return <Badge variant="error" className="gap-1"><AlertCircle className="h-3 w-3" />Hata</Badge>
  return <Badge variant="outline" className="gap-1"><Clock className="h-3 w-3" />Bekliyor</Badge>
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  async function fetchDocs() {
    try {
      const data = await docsApi.list()
      setDocs(data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()))
    } catch {
      toast.error('Belgeler yüklenemedi')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDocs() }, [])

  // Poll for processing docs
  useEffect(() => {
    const processing = docs.some(d => d.status === 'processing' || d.status === 'pending')
    if (processing) {
      intervalRef.current = setInterval(fetchDocs, 3000)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [docs])

  async function uploadFile(file: File) {
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain']
    if (!allowed.includes(file.type) && !file.name.endsWith('.pdf') && !file.name.endsWith('.docx') && !file.name.endsWith('.txt')) {
      toast.error('Sadece PDF, DOCX veya TXT dosyaları kabul edilir')
      return
    }
    setUploading(true)
    setUploadProgress(0)
    // fake progress
    const prog = setInterval(() => setUploadProgress(p => Math.min(p + 10, 85)), 200)
    try {
      await docsApi.upload(file)
      clearInterval(prog)
      setUploadProgress(100)
      toast.success(`${file.name} yüklendi, işleniyor...`)
      await fetchDocs()
    } catch (err: any) {
      toast.error(err.message || 'Yükleme başarısız')
    } finally {
      clearInterval(prog)
      setUploading(false)
      setUploadProgress(0)
    }
  }

  function handleFiles(files: FileList | null) {
    if (!files) return
    Array.from(files).forEach(uploadFile)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    handleFiles(e.dataTransfer.files)
  }

  const totalChunks = docs.filter(d => d.status === 'ready').reduce((a, d) => a + (d.chunk_count || 0), 0)

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="h-14 flex-shrink-0 flex items-center justify-between px-6 border-b border-border">
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-neon" />
          <span className="font-semibold text-sm">Belgeler</span>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchDocs} className="h-7 px-2 text-xs gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Yenile
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Toplam Belge', value: docs.length, icon: FileText },
              { label: 'Hazır', value: docs.filter(d => d.status === 'ready').length, icon: CheckCircle2 },
              { label: 'Toplam Parça', value: totalChunks, icon: Layers },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="rounded-xl border border-border bg-card/50 p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <Icon className="h-3.5 w-3.5 text-neon/60" />
                </div>
                <p className="text-2xl font-bold tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          {/* Upload zone */}
          <div
            className={cn(
              'relative rounded-2xl border-2 border-dashed transition-all cursor-pointer',
              dragOver ? 'border-neon bg-neon/5' : 'border-border hover:border-neon/40 hover:bg-card/50',
              uploading && 'pointer-events-none opacity-60'
            )}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef} type="file" multiple className="hidden"
              accept=".pdf,.docx,.txt"
              onChange={e => handleFiles(e.target.files)}
            />
            <div className="flex flex-col items-center justify-center py-12 space-y-3">
              <div className={cn(
                'h-12 w-12 rounded-2xl border flex items-center justify-center transition-all',
                dragOver ? 'bg-neon/20 border-neon/40 scale-110' : 'bg-secondary border-border'
              )}>
                {uploading
                  ? <Loader2 className="h-6 w-6 text-neon animate-spin" />
                  : <Upload className={cn('h-6 w-6', dragOver ? 'text-neon' : 'text-muted-foreground')} />
                }
              </div>
              <div className="text-center">
                <p className="text-sm font-medium">{uploading ? 'Yükleniyor...' : 'Belge yükle'}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {dragOver ? 'Dosyayı bırak!' : 'Sürükle bırak ya da tıkla · PDF, DOCX, TXT'}
                </p>
              </div>
            </div>
            {uploading && uploadProgress > 0 && (
              <div className="px-8 pb-6">
                <Progress value={uploadProgress} className="h-1" />
              </div>
            )}
          </div>

          {/* Documents list */}
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Yüklenen Belgeler</h2>
            {loading
              ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-border">
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
              ))
              : docs.length === 0
                ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <FolderOpen className="h-10 w-10 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Henüz belge yok</p>
                    <p className="text-xs text-muted-foreground/60 mt-0.5">Yukarıdan dosya yükle</p>
                  </div>
                )
                : docs.map(doc => (
                  <div
                    key={doc.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card/30 hover:bg-card/60 transition-colors"
                  >
                    <div className="h-8 w-8 rounded-lg bg-secondary border border-border flex items-center justify-center flex-shrink-0">
                      {getFileIcon(doc.file_type || '')}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{doc.filename}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {doc.page_count && (
                          <span className="text-[10px] text-muted-foreground">{doc.page_count} sayfa</span>
                        )}
                        {doc.chunk_count != null && doc.chunk_count > 0 && (
                          <>
                            <span className="text-[10px] text-muted-foreground/40">·</span>
                            <span className="text-[10px] text-muted-foreground">{doc.chunk_count} parça</span>
                          </>
                        )}
                        <span className="text-[10px] text-muted-foreground/40">·</span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(doc.created_at).toLocaleDateString('tr-TR')}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={doc.status || 'pending'} />
                  </div>
                ))
            }
          </div>
        </div>
      </div>
    </div>
  )
}
