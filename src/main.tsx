import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

// Always start at the top on page refresh, and land on /today when reloading
if (typeof window !== 'undefined') {
  if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual'
  }
  const navEntry = window.performance?.getEntriesByType?.('navigation')?.[0] as
    | PerformanceNavigationTiming
    | undefined
  const isReload =
    navEntry?.type === 'reload' ||
    (window.performance as unknown as { navigation?: { type?: number } })?.navigation?.type === 1

  if (isReload && window.location.pathname !== '/today') {
    window.history.replaceState(null, '', '/today')
  }
  window.scrollTo(0, 0)

  // Apply saved theme synchronously before first paint to prevent any flash/jerk
  try {
    const rawSettings = window.localStorage.getItem('collectiq_settings_v1')
    const parsedTheme = rawSettings ? JSON.parse(rawSettings)?.theme : 'system'
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
    if (parsedTheme === 'dark' || (parsedTheme !== 'light' && prefersDark)) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  } catch {
    // ignore storage errors
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Register offline-first Service Worker in production builds
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignore registration failures in restricted environments
    })
  })
}
