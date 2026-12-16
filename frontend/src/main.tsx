import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PublicSite } from './website/PublicSite.tsx'

// /s/<slug> is a published business website; everything else is the Kadai studio.
const slug = location.pathname.match(/^\/s\/([\w-]+)/)?.[1]

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {slug ? <PublicSite slug={slug} /> : <App />}
  </StrictMode>,
)
