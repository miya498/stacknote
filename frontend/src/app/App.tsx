import { Button } from '@/shared/ui/button'

function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
      <h1 className="text-4xl font-bold">StackNote</h1>
      <p className="text-muted-foreground">学んだ技術を、自分の資産にする。</p>

      <div className="flex flex-wrap justify-center gap-2">
        <Button>Default</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="ghost">Ghost</Button>
        <Button disabled>Disabled</Button>
      </div>
    </main>
  )
}

export default App
