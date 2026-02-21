'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { BookOpen, MessageSquare, Brain, Network, Zap, Shield, Server } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function LandingPage() {
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('eddie_token')
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        if (payload.exp && Date.now() < payload.exp * 1000) {
          router.replace('/chat')
          return
        }
      } catch {}
    }
  }, [])

  return (
    <div className="min-h-[100dvh] bg-background text-foreground overflow-x-hidden">
      {/* Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 h-14 border-b border-border/50 bg-background/80 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-neon/10 border border-neon/30 flex items-center justify-center">
            <BookOpen className="h-4 w-4 text-neon" />
          </div>
          <span className="font-bold text-base">eddie<span className="text-neon">.</span></span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">Giriş</Button>
          </Link>
          <Link href="/register">
            <Button size="sm" className="bg-neon text-black hover:bg-neon/90 font-semibold">Başla</Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="pt-32 pb-20 px-6 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-neon/20 bg-neon/5 text-neon text-xs font-medium mb-8">
          <div className="h-1.5 w-1.5 rounded-full bg-neon animate-pulse-neon" />
          Self-hosted · Sıfır abonelik · Sıfır veri sızıntısı
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight mb-6">
          Ders notlarından<br />
          <span className="text-neon">gerçekten öğren.</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-10 leading-relaxed">
          Belgelerini yükle, yapay zeka sana onlardan öğretsin.
          Halüsinasyon yok — sadece kendi notlarından cevaplar.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/register">
            <Button size="lg" className="bg-neon text-black hover:bg-neon/90 font-bold px-8 h-12 text-base w-full sm:w-auto">
              Ücretsiz Başla
            </Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="outline" className="border-border hover:border-neon/40 h-12 px-8 text-base w-full sm:w-auto">
              Giriş Yap
            </Button>
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 pb-20 max-w-5xl mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: MessageSquare, title: 'Akıllı Sohbet',    desc: 'Belgelerinle sohbet et. Her cevap yüklediğin kaynaklara dayanır — AI uydurmaz.',           color: 'text-neon' },
            { icon: Brain,         title: 'Otomatik Sınav',   desc: 'Notlarından çoktan seçmeli sorular üretir. Sınavdan önce kendini test et.',                 color: 'text-blue-400' },
            { icon: Network,       title: 'Bilgi Grafı',      desc: 'Kavramlar arası ilişkileri görsel olarak keşfet. D3.js force graph ile interaktif.',        color: 'text-purple-400' },
            { icon: Shield,        title: 'Tamamen Özel',     desc: 'Veriler yalnızca senin sunucunda. Hiçbir harici API, hiçbir izleme.',                        color: 'text-green-400' },
            { icon: Zap,           title: 'PWA — Offline',    desc: 'Telefona yükle, ana ekrana ekle. İnternet kesilse de çalışır.',                              color: 'text-yellow-400' },
            { icon: Server,        title: 'Kendi Sunucun',    desc: 'llama3.2:3b lokal çalışır. Abonelik yok, token limiti yok, sınır yok.',                     color: 'text-orange-400' },
          ].map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="glass-card p-5 rounded-xl hover:border-neon/20 transition-colors">
              <Icon className={`h-6 w-6 mb-3 ${color}`} />
              <h3 className="font-semibold mb-1.5 text-sm">{title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 pb-24 text-center">
        <div className="max-w-md mx-auto glass-card rounded-2xl p-8 border-neon/10">
          <h2 className="text-2xl font-bold mb-3">Hemen dene</h2>
          <p className="text-sm text-muted-foreground mb-6">Hesap oluştur, belge yükle, AI ile çalış.</p>
          <Link href="/register" className="block">
            <Button className="w-full bg-neon text-black hover:bg-neon/90 font-bold h-11">
              Ücretsiz Hesap Oluştur
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-6 text-center text-xs text-muted-foreground">
        eddie. · Self-hosted Academic AI · <span className="text-neon/60">162.55.176.72</span>
      </footer>
    </div>
  )
}

