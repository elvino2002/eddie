'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { quizApi, docsApi, type Document, type QuizAttempt } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { Brain, Zap, Clock, Trophy, FileText, ChevronRight, Loader2, Hash } from 'lucide-react'

export default function QuizPage() {
  const router = useRouter()
  const [docs, setDocs] = useState<Document[]>([])
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [docsLoading, setDocsLoading] = useState(true)
  const [attemptsLoading, setAttemptsLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [selectedDoc, setSelectedDoc] = useState<string>('')
  const [questionCount, setQuestionCount] = useState('5')

  useEffect(() => {
    docsApi.list()
      .then(d => { setDocs(d.filter(doc => doc.status === 'ready')); setDocsLoading(false) })
      .catch(() => setDocsLoading(false))
    quizApi.list()
      .then(a => { setAttempts(a); setAttemptsLoading(false) })
      .catch(() => setAttemptsLoading(false))
  }, [])

  async function handleGenerate() {
    if (!selectedDoc) { toast.error('Belge seç'); return }
    setGenerating(true)
    try {
      const attempt = await quizApi.generate(selectedDoc, parseInt(questionCount))
      toast.success('Sınav hazır!')
      router.push(`/quiz/${attempt.id}`)
    } catch (err: any) {
      toast.error(err.message || 'Sınav üretilemedi')
    } finally {
      setGenerating(false)
    }
  }

  function scoreColor(score: number, total: number) {
    const pct = score / total
    if (pct >= 0.8) return 'text-neon'
    if (pct >= 0.5) return 'text-yellow-400'
    return 'text-red-400'
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="h-14 flex-shrink-0 flex items-center px-6 border-b border-border gap-2">
        <Brain className="h-4 w-4 text-neon" />
        <span className="font-semibold text-sm">Sınav Modu</span>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">

          {/* Generate card */}
          <Card className="glass-card border-neon/10">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-neon" />
                <CardTitle className="text-base">Yeni Sınav Oluştur</CardTitle>
              </div>
              <CardDescription>Notlarından otomatik soru üretilir. Tüm sorular belgedeki gerçeklerden çıkar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Belge</Label>
                  <Select value={selectedDoc} onValueChange={setSelectedDoc} disabled={docsLoading}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder={docsLoading ? 'Yükleniyor...' : 'Belge seç'} />
                    </SelectTrigger>
                    <SelectContent>
                      {docs.map(doc => (
                        <SelectItem key={doc.id} value={doc.id}>
                          <span className="flex items-center gap-2">
                            <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="truncate max-w-[200px]">{doc.filename}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Soru Sayısı</Label>
                  <Select value={questionCount} onValueChange={setQuestionCount}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['3', '5', '7', '10'].map(n => (
                        <SelectItem key={n} value={n}>{n} soru</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                onClick={handleGenerate}
                disabled={!selectedDoc || generating}
                variant="neon"
                className="w-full"
              >
                {generating
                  ? <><Loader2 className="h-4 w-4 animate-spin" /> Sorular üretiliyor...</>
                  : <><Zap className="h-4 w-4" /> Sınav Başlat</>
                }
              </Button>
            </CardContent>
          </Card>

          {/* Past attempts */}
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Geçmiş Sınavlar</h2>
            {attemptsLoading
              ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-border">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-3 w-40" />
                    <Skeleton className="h-2.5 w-24" />
                  </div>
                  <Skeleton className="h-6 w-12 rounded-full" />
                </div>
              ))
              : attempts.length === 0
                ? (
                  <div className="flex flex-col items-center py-12 text-center">
                    <Brain className="h-10 w-10 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Henüz sınav yok</p>
                    <p className="text-xs text-muted-foreground/60 mt-0.5">İlk sınavını yukarıdan oluştur</p>
                  </div>
                )
                : attempts.map(a => {
                  const total = Array.isArray(a.questions) ? a.questions.length : 0
                  const scored = a.score != null
                  return (
                    <button
                      key={a.id}
                      onClick={() => router.push(`/quiz/${a.id}`)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border border-border bg-card/30 hover:bg-card/60 transition-colors text-left group"
                    >
                      <div className="h-9 w-9 rounded-lg bg-secondary border border-border flex items-center justify-center flex-shrink-0">
                        {scored
                          ? <Trophy className={cn('h-4 w-4', scoreColor(a.score!, total))} />
                          : <Hash className="h-4 w-4 text-muted-foreground" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{total} soruluk sınav</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(a.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {scored
                        ? <span className={cn('text-sm font-bold tabular-nums', scoreColor(a.score!, total))}>
                            {a.score}/{total}
                          </span>
                        : <Badge variant="outline" className="text-[10px]">Tamamlanmadı</Badge>
                      }
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
                    </button>
                  )
                })
            }
          </div>
        </div>
      </div>
    </div>
  )
}
