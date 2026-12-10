
import { Check, Monitor, Moon, Sun } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

import { useTheme, type Theme } from './theme-context'

const themeOptions = [
  { value: 'light', label: 'ライト', icon: Sun },
  { value: 'dark', label: 'ダーク', icon: Moon },
  { value: 'system', label: 'システム', icon: Monitor },
] as const satisfies readonly {
  value: Theme
  label: string
  icon: typeof Sun
}[]

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  const CurrentIcon =
    theme === 'light'
      ? Sun
      : theme === 'dark'
        ? Moon
        : Monitor

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="テーマを変更"
          />
        }
      >
        <CurrentIcon />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        {themeOptions.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => setTheme(option.value)}
          >
            <option.icon />

            <span>{option.label}</span>

            {theme === option.value && (
              <Check className="ml-auto" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
