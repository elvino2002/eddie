'use client'
import { useState } from 'react'
import { toast } from 'sonner'
import { authApi, clearToken } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { User, Mail, Lock, LogOut, Loader2, Shield } from 'lucide-react'

export default function ProfilePage() {
  const router = useRouter()
  const { user, ready, refreshUser } = useAuth(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({ username: '', email: '', currentPassword: '', newPassword: '', confirmPassword: '' })

  if (!ready || !user) return null

  const initials = user.username.slice(0, 2).toUpperCase()

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      toast.error('Yeni şifreler eşleşmiyor')
      return
    }
    const payload: Record<string, string> = {}
    if (form.username && form.username !== user?.username) payload.username = form.username
    if (form.email && form.email !== user?.email) payload.email = form.email
    if (form.newPassword) {
      payload.current_password = form.currentPassword
      payload.new_password = form.newPassword
    }
    if (Object.keys(payload).length === 0) {
      toast.info('Değiştirilecek bir şey yok')
      return
    }
    setSaving(true)
    try {
      const updated = await authApi.updateProfile(payload)
      refreshUser(updated)
      toast.success('Profil güncellendi ✓')
      setForm({ username: '', email: '', currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err: any) {
      toast.error(err.message || 'Güncellenemedi')
    } finally {
      setSaving(false)
    }
  }

  function handleLogout() {
    clearToken()
    router.push('/login')
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold">Profil</h1>
          <p className="text-sm text-muted-foreground">Hesap bilgilerini yönet</p>
        </div>

        {/* Avatar Card */}
        <div className="flex items-center gap-4 p-5 rounded-xl bg-card border border-border">
          <Avatar className="h-16 w-16">
            <AvatarFallback className="text-2xl font-bold bg-neon/10 text-neon border-2 border-neon/20">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold text-lg">{user.username}</p>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            <p className="text-xs text-muted-foreground/60 mt-0.5">
              Kayıt: {new Date(user.created_at).toLocaleDateString('tr-TR')}
            </p>
          </div>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSave} className="space-y-5">
          <div className="p-5 rounded-xl bg-card border border-border space-y-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <User className="h-4 w-4 text-neon" /> Kimlik Bilgileri
            </h2>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Kullanıcı adı</Label>
              <Input
                placeholder={user.username}
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                className="bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">E-posta</Label>
              <Input
                type="email"
                placeholder={user.email}
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="bg-background"
              />
            </div>
          </div>

          <div className="p-5 rounded-xl bg-card border border-border space-y-4">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Lock className="h-4 w-4 text-neon" /> Şifre Değiştir
            </h2>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Mevcut şifre</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={form.currentPassword}
                onChange={e => setForm(f => ({ ...f, currentPassword: e.target.value }))}
                className="bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Yeni şifre</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={form.newPassword}
                onChange={e => setForm(f => ({ ...f, newPassword: e.target.value }))}
                className="bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Yeni şifre (tekrar)</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={form.confirmPassword}
                onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                className="bg-background"
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="w-full bg-neon text-black hover:bg-neon/90 font-semibold h-11"
          >
            {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Kaydediliyor...</> : 'Değişiklikleri Kaydet'}
          </Button>
        </form>

        <Separator />

        {/* Danger zone */}
        <div className="space-y-3">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <Shield className="h-3.5 w-3.5" /> Hesap
          </h2>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full border-red-500/20 text-red-400 hover:bg-red-500/10 hover:border-red-500/40 h-11"
          >
            <LogOut className="h-4 w-4 mr-2" /> Çıkış Yap
          </Button>
        </div>
      </div>
    </div>
  )
}
