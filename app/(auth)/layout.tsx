export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-neon/3 rounded-full blur-[120px]" />
      </div>
      <div className="relative w-full max-w-sm px-4">
        {children}
      </div>
    </div>
  )
}
