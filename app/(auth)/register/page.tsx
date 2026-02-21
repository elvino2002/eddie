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

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ email: '', username: '', password: '' })
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.password.length < 6) { toast.error('Şifre en az 6 karakter olmalı'); return }
    setLoading(true)
    try {
      const res = await authApi.register(form.email, form.username, form.password)
      setToken(res.access_token)
      localStorage.setItem('eddie_user', JSON.stringify(res.user))
      toast.success('Hesap oluşturuldu!')
      router.push('/chat')
    } catch (err: any) {
      toast.error(err.message || 'Kayıt başarısız')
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
        <CardDescription>Yeni hesap oluştur</CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">E-posta</Label>
            <Input id="email" type="email" placeholder="sen@universite.edu.tr"
              value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="username">Kullanıcı adı</Label>
            <Input id="username" placeholder="ogrenci_42"
              value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Şifre</Label>
            <Input id="password" type="password" placeholder="En az 6 karakter"
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <Button type="submit" variant="neon" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Hesap Oluştur
          </Button>
        </form>
        <Separator className="my-4" />
        <p className="text-center text-sm text-muted-foreground">
          Zaten hesabın var mı?{' '}
          <Link href="/login" className="text-neon hover:underline font-medium">Giriş yap</Link>
        </p>
      </CardContent>
    </Card>
  )
}
