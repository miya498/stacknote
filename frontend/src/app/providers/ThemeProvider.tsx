import { ThemeContext, type Theme } from "@/shared/theme/theme-context"
import { useEffect, useMemo, useState, type ReactNode } from "react"

const STORAGE_KEY = 'stacknote-theme'
const DARK_MODE_QUERY = '(prefers-color-scheme: dark)'

function getInitialTheme(): Theme {
    const storedTheme = localStorage.getItem(STORAGE_KEY)

    if(
        storedTheme === 'light' ||
        storedTheme === 'dark' ||
        storedTheme === 'system'
    ){
        return storedTheme
    }

    return 'system'
}

type ThemeProviderProps = {
    children: ReactNode
}

export function ThemeProvider({
    children,
}: ThemeProviderProps) {
    const [theme, setTheme] = useState<Theme>(getInitialTheme)

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, theme)

        const root = document.documentElement
        const mediaQuery = window.matchMedia(DARK_MODE_QUERY)

        function applyTheme() {
            const resolvedTheme =
            theme === 'system' ? mediaQuery.matches ? 'dark' : 'light' : theme

            root.classList.remove('light', 'dark')
            root.classList.add(resolvedTheme)
        }

        applyTheme()

        if(theme === 'system'){
            mediaQuery.addEventListener('change', applyTheme)

            return () => {
                mediaQuery.removeEventListener('change', applyTheme)
            }
        }
    }, [theme])

    const value = useMemo( () => ({ theme, setTheme }), [theme],)

    return(
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    )
}