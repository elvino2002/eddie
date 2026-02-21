'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { toast } from 'sonner'
import { authApi, setToken } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { BookOpen, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await authApi.login(form.email, form.password)
      setToken(res.access_token)
      localStorage.setItem('eddie_user', JSON.stringify(res.user))
      toast.success(`Hoşgeldin, ${res.user.username}!`)
      router.push('/chat')
    } catch (err: any) {
      toast.error(err.message || 'Giriş başarısız')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="glass-card border-border/50">
      <CardHeader className="text-center pb-2">
        <div className="flex items-center justify-center mb-3">
          <div className="h-10 w-10 rounded-xl bg-neon/10 border border-neon/30 flex items-center justify-center">
            <BookOpen className="h-5 w-5 text-neon" />
          </div>
        </div>
        <CardTitle className="text-2xl font-bold">
          eddie<span className="text-neon">.</span>
        </CardTitle>
        <CardDescription>Hesabına giriş yap</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">E-posta</Label>
            <Input
              id="email" type="email" placeholder="sen@universite.edu.tr"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
              required autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Şifre</Label>
            <Input
              id="password" type="password" placeholder="••••••••"
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <Button type="submit" variant="neon" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Giriş Yap
          </Button>
        </form>
        <Separator className="my-4" />
        <p className="text-center text-sm text-muted-foreground">
          Hesabın yok mu?{' '}
          <Link href="/register" className="text-neon hover:underline font-medium">
            Kayıt ol
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
