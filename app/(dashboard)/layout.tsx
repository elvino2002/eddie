'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { clearToken } from '@/lib/api'
import { useAuth } from '@/hooks/useAuth'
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
  BookOpen, LogOut, User, ChevronRight, Zap
} from 'lucide-react'

const NAV = [
  { href: '/chat',      label: 'Sohbet',    icon: MessageSquare },
  { href: '/documents', label: 'Belgeler',  icon: FolderOpen    },
  { href: '/quiz',      label: 'Sınav',     icon: Brain         },
  { href: '/graph',     label: 'Graf',      icon: Network       },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname()
  const router = useRouter()
  const { user, ready } = useAuth(true)

  function handleLogout() {
    clearToken()
    toast.success('Güle güle!')
    router.push('/login')
  }

  const initials = user?.username?.slice(0, 2).toUpperCase() || 'ME'

  if (!ready) return null

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-[100dvh] bg-background overflow-hidden">

        {/* ── Desktop Sidebar (md+) ─────────────────────────────── */}
        <aside className="hidden md:flex w-60 flex-shrink-0 flex-col border-r border-border bg-card/40">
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
            <p className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Menü</p>
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = path.startsWith(href)
              return (
                <Link key={href} href={href} className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all group',
                  active ? 'bg-neon/10 text-neon border border-neon/20 font-medium'
                         : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}>
                  <Icon className={cn('h-4 w-4 flex-shrink-0', active ? 'text-neon' : 'text-muted-foreground group-hover:text-foreground')} />
                  <span>{label}</span>
                  {active && <ChevronRight className="h-3 w-3 ml-auto text-neon/60" />}
                </Link>
              )
            })}
            <Separator className="my-2" />
            <Link href="/profile" className={cn(
              'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all group',
              path === '/profile' ? 'bg-neon/10 text-neon border border-neon/20 font-medium'
                                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            )}>
              <User className="h-4 w-4 flex-shrink-0" />
              <span>Profil</span>
            </Link>
          </nav>

          {/* AI Status */}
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
                    <AvatarFallback className="text-[10px] bg-neon/10 text-neon border border-neon/20">{initials}</AvatarFallback>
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
                <DropdownMenuItem onClick={() => router.push('/profile')}>
                  <User className="h-4 w-4" /> Profil
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="text-red-400 focus:text-red-400 focus:bg-red-500/10">
                  <LogOut className="h-4 w-4" /> Çıkış Yap
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </aside>

        {/* ── Main Content ─────────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          {/* Mobile top bar */}
          <header className="md:hidden flex items-center justify-between px-4 h-12 border-b border-border bg-card/60 backdrop-blur flex-shrink-0">
            <Link href="/chat" className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-md bg-neon/10 border border-neon/30 flex items-center justify-center">
                <BookOpen className="h-3.5 w-3.5 text-neon" />
              </div>
              <span className="text-sm font-bold">eddie<span className="text-neon">.</span></span>
            </Link>
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-neon animate-pulse-neon" />
              <Link href="/profile">
                <Avatar className="h-7 w-7">
                  <AvatarFallback className="text-[10px] bg-neon/10 text-neon border border-neon/20">{initials}</AvatarFallback>
                </Avatar>
              </Link>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-hidden">
            {children}
          </main>

          {/* ── Mobile Bottom Nav ──────────────────────────────── */}
          <nav className="md:hidden flex items-center border-t border-border bg-card/90 backdrop-blur safe-bottom flex-shrink-0">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = path.startsWith(href)
              return (
                <Link key={href} href={href} className={cn(
                  'flex-1 flex flex-col items-center gap-0.5 py-2.5 transition-colors',
                  active ? 'text-neon' : 'text-muted-foreground'
                )}>
                  <Icon className={cn('h-5 w-5', active && 'drop-shadow-[0_0_6px_rgba(0,255,65,0.6)]')} />
                  <span className="text-[10px] font-medium">{label}</span>
                </Link>
              )
            })}
          </nav>
        </div>
      </div>
    </TooltipProvider>
  )
}

