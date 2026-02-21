'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { clearToken } from '@/lib/api'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import {
  MessageSquare, FolderOpen, Brain, Network,
  BookOpen, LogOut, Settings, ChevronRight, Zap
} from 'lucide-react'

const NAV = [
  { href: '/chat',      label: 'Sohbet',        icon: MessageSquare, desc: 'AI ile konuş' },
  { href: '/documents', label: 'Belgeler',       icon: FolderOpen,    desc: 'Not yükle, yönet' },
  { href: '/quiz',      label: 'Sınav',          icon: Brain,         desc: 'Kendini test et' },
]

interface User { id: string; email: string; username: string }

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('eddie_token')
    if (!token) { router.push('/login'); return }
    const u = localStorage.getItem('eddie_user')
    if (u) try { setUser(JSON.parse(u)) } catch {}
  }, [])

  function handleLogout() {
    clearToken()
    toast.success('Güle güle!')
    router.push('/login')
  }

  const initials = user?.username?.slice(0, 2).toUpperCase() || 'ME'

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-screen bg-background overflow-hidden">
        {/* Sidebar */}
        <aside className="w-60 flex-shrink-0 flex flex-col border-r border-border bg-card/40">
          {/* Logo */}
          <div className="h-14 flex items-center px-4 border-b border-border">
            <Link href="/chat" className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-lg bg-neon/10 border border-neon/30 flex items-center justify-center">
                <BookOpen className="h-4 w-4 text-neon" />
              </div>
              <span className="text-base font-bold tracking-tight">
                eddie<span className="text-neon">.</span>
              </span>
            </Link>
          </div>

          {/* Nav */}
          <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
            <p className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Menü
            </p>
            {NAV.map(({ href, label, icon: Icon, desc }) => {
              const active = path.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all group',
                    active
                      ? 'bg-neon/10 text-neon border border-neon/20 font-medium'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  )}
                >
                  <Icon className={cn('h-4 w-4 flex-shrink-0', active ? 'text-neon' : 'text-muted-foreground group-hover:text-foreground')} />
                  <span>{label}</span>
                  {active && <ChevronRight className="h-3 w-3 ml-auto text-neon/60" />}
                </Link>
              )
            })}

            <Separator className="my-2" />

            <p className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              Keşfet
            </p>
            <Link
              href="/graph"
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all group',
                path.startsWith('/graph')
                  ? 'bg-neon/10 text-neon border border-neon/20 font-medium'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              <Network className="h-4 w-4 flex-shrink-0" />
              <span>Bilgi Grafı</span>
            </Link>
          </nav>

          {/* Status dot */}
          <div className="px-3 py-2 mx-2 mb-1 rounded-lg bg-neon/5 border border-neon/10">
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-neon animate-pulse-neon" />
              <span className="text-[10px] text-neon/70 font-mono">llama3.2:3b · online</span>
            </div>
          </div>

          {/* User */}
          <div className="p-2 border-t border-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-secondary transition-colors">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="text-[10px] bg-neon/10 text-neon border border-neon/20">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-xs font-medium truncate">{user?.username || '...'}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{user?.email || ''}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-xs text-muted-foreground">Giriş yapıldı</p>
                  <p className="font-medium truncate">{user?.username}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                  <LogOut className="h-4 w-4" /> Çıkış Yap
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-hidden">
          {children}
        </main>
      </div>
    </TooltipProvider>
  )
}
