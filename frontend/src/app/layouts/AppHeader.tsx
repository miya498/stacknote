import { ThemeToggle } from '@/shared/theme/ThemeToggle'
import { SidebarTrigger } from '@/shared/ui/sidebar'

export function AppHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
      <SidebarTrigger />

      <span className="font-semibold">StackNote</span>

      <div className='ml-auto'>
        <ThemeToggle />
      </div>
    </header>
  )
}
