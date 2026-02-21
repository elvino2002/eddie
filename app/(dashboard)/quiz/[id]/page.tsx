'use client'
import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { quizApi, type QuizAttempt, type QuizQuestion } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { CheckCircle2, XCircle, Trophy, ArrowLeft, ChevronRight, Loader2, RotateCcw } from 'lucide-react'

interface Answer { questionIndex: number; chosen: number; correct: boolean }

export default function QuizAttemptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null)
  const [loading, setLoading] = useState(true)
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    quizApi.get(id)
      .then(a => {
        setAttempt(a)
        if (a.score != null) setDone(true)
      })
      .catch(() => toast.error('Sınav yüklenemedi'))
      .finally(() => setLoading(false))
  }, [id])

  const questions: QuizQuestion[] = attempt?.questions || []
  const q = questions[current]
  const progress = questions.length > 0 ? ((current + 1) / questions.length) * 100 : 0

  function handleSelect(idx: number) {
    if (revealed) return
    setSelected(idx)
    setRevealed(true)
    const correctStr = q.correct_answer
    const correctIdx = q.options ? q.options.indexOf(correctStr) : -1
    const correct = idx === correctIdx || (q.options && q.options[idx] === correctStr) || false
    setAnswers(prev => [...prev, { questionIndex: current, chosen: idx, correct }])
  }

  async function handleNext() {
    if (current < questions.length - 1) {
      setCurrent(c => c + 1)
      setSelected(null)
      setRevealed(false)
    } else {
      setSubmitting(true)
      const finalScore = answers.filter(a => a.correct).length
      // Build answers dict: { "0": "chosen_option_text", "1": "...", ... }
      const answersDict: Record<string, string> = {}
      answers.forEach(a => {
        const q2 = questions[a.questionIndex]
        answersDict[String(a.questionIndex)] = q2.options?.[a.chosen] ?? String(a.chosen)
      })
      try {
        await quizApi.submit(id, answersDict)
        setDone(true)
        toast.success(`Sınav tamamlandı! ${finalScore}/${questions.length}`)
        const updated = await quizApi.get(id)
        setAttempt(updated)
      } catch (err: any) {
        toast.error(err.message || 'Gönderme başarısız')
      } finally {
        setSubmitting(false)
      }
    }
  }

  if (loading) return (
    <div className="h-full flex items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-neon/50" />
    </div>
  )

  if (!attempt) return (
    <div className="h-full flex items-center justify-center text-muted-foreground">
      Sınav bulunamadı
    </div>
  )

  const finalScore = attempt.score ?? answers.filter(a => a.correct).length

  // Results screen
  if (done) {
    const total = questions.length
    const pct = total > 0 ? Math.round((finalScore / total) * 100) : 0
    return (
      <div className="h-full flex flex-col">
        <div className="h-14 flex-shrink-0 flex items-center px-6 border-b border-border gap-2">
          <button onClick={() => router.push('/quiz')} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="font-semibold text-sm">Sonuçlar</span>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-xl mx-auto space-y-6">
            {/* Score card */}
            <div className="text-center py-10 space-y-4">
              <div className={cn(
                'inline-flex h-20 w-20 rounded-3xl items-center justify-center border-2',
                pct >= 80 ? 'bg-neon/10 border-neon/30' : pct >= 50 ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-red-500/10 border-red-500/30'
              )}>
                <Trophy className={cn('h-9 w-9', pct >= 80 ? 'text-neon' : pct >= 50 ? 'text-yellow-400' : 'text-red-400')} />
              </div>
              <div>
                <p className={cn('text-5xl font-black tabular-nums', pct >= 80 ? 'text-neon' : pct >= 50 ? 'text-yellow-400' : 'text-red-400')}>
                  {finalScore}/{total}
                </p>
                <p className="text-muted-foreground text-sm mt-1">
                  {pct >= 80 ? 'Mükemmel! 🎉' : pct >= 50 ? 'İyi iş! Biraz daha çalış.' : 'Notlarına tekrar bak.'}
                </p>
              </div>
              <Progress value={pct} className="h-2 max-w-xs mx-auto" />
            </div>

            <Separator />

            {/* Question review */}
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">Cevap Anahtarı</h2>
              {questions.map((qq, i) => (
                <div key={i} className="p-3 rounded-xl border border-border bg-card/30 space-y-2">
                  <p className="text-sm font-medium">{i + 1}. {qq.question}</p>
                  <div className="space-y-1">
                    {(qq.options || []).map((opt, oi) => (
                      <div key={oi} className={cn(
                        'flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs',
                        opt === qq.correct_answer ? 'bg-neon/10 text-neon border border-neon/20' : 'text-muted-foreground'
                      )}>
                        {opt === qq.correct_answer
                          ? <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" />
                          : <div className="h-3.5 w-3.5" />
                        }
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <Button variant="neon" className="w-full" onClick={() => router.push('/quiz')}>
              <RotateCcw className="h-4 w-4" /> Yeni Sınav
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Active quiz
  return (
    <div className="h-full flex flex-col">
      <div className="h-14 flex-shrink-0 flex items-center px-6 border-b border-border gap-3">
        <button onClick={() => router.push('/quiz')} className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <span className="font-semibold text-sm flex-1">Sınav</span>
        <span className="text-xs text-muted-foreground tabular-nums">{current + 1} / {questions.length}</span>
      </div>

      {/* Progress bar */}
      <div className="h-0.5 bg-border">
        <div className="h-full bg-neon transition-all duration-500" style={{ width: `${progress}%` }} />
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-xl mx-auto space-y-6">
          {/* Score so far */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{answers.filter(a => a.correct).length} doğru</span>
            <span>{answers.filter(a => !a.correct).length} yanlış</span>
          </div>

          {/* Question */}
          <div className="space-y-4">
            <p className="text-base font-semibold leading-relaxed">{q?.question}</p>
            <div className="space-y-2">
              {q?.options?.map((opt, i) => {
                const isChosen = selected === i
                const isCorrect = opt === q.correct_answer
                let style = 'border-border bg-card/30 text-foreground hover:border-border/80 hover:bg-card/50'
                if (revealed) {
                  if (isCorrect) style = 'border-neon/40 bg-neon/10 text-neon'
                  else if (isChosen && !isCorrect) style = 'border-red-500/40 bg-red-500/10 text-red-400'
                  else style = 'border-border bg-card/20 text-muted-foreground'
                } else if (isChosen) {
                  style = 'border-neon/30 bg-neon/5 text-neon'
                }
                return (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    disabled={revealed}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-sm text-left transition-all',
                      style,
                      !revealed && 'cursor-pointer'
                    )}
                  >
                    <span className={cn(
                      'h-6 w-6 rounded-full border flex items-center justify-center text-xs font-bold flex-shrink-0',
                      revealed && isCorrect ? 'border-neon text-neon' : 'border-current'
                    )}>
                      {revealed && isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> :
                       revealed && isChosen && !isCorrect ? <XCircle className="h-3.5 w-3.5" /> :
                       String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </button>
                )
              })}
            </div>
          </div>

          {revealed && (
            <Button
              onClick={handleNext}
              disabled={submitting}
              variant="neon"
              className="w-full"
            >
              {submitting
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Kaydediliyor...</>
                : current < questions.length - 1
                  ? <><ChevronRight className="h-4 w-4" /> Sonraki Soru</>
                  : <><Trophy className="h-4 w-4" /> Sonuçları Gör</>
              }
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
