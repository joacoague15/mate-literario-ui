import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.tsx'
import { checkForUpdatesWhenVisible, markUpdateReady, setApplyUpdate } from '@/lib/app-update'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Caches the app shell so the app opens offline, and asks before switching to a new version. No service worker in dev.
const updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh: markUpdateReady,
  onRegisteredSW: (_url, registration) => {
    if (registration) checkForUpdatesWhenVisible(registration)
  },
})
setApplyUpdate(() => void updateServiceWorker(true))
