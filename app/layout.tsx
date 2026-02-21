import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'

export const metadata: Metadata = {
  title: 'Eddie — Akademik AI Asistan',
  description: 'Self-hosted AI ile ders notlarından öğren. Halüsinasyon yok, abonelik yok.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className="dark">
      <body className="min-h-screen bg-background font-sans antialiased">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: { background: 'hsl(0 0% 7%)', border: '1px solid hsl(0 0% 14%)', color: '#fff' },
          }}
        />
      </body>
    </html>
  )
}
