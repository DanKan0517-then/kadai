import { Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { Interview } from './components/Interview'
import { Review } from './components/Review'
import { TopBar } from './components/TopBar'
import { Welcome } from './components/Welcome'
import { Generating } from './studio/Generating'
import { Studio } from './studio/Studio'
import { useStore } from './store'

export default function App() {
  const { phase, state, site, boot } = useStore()
  useEffect(() => { boot() }, [boot])

  if (phase === 'studio' && site) return <Studio initial={site} />

  return (
    <div className="min-h-screen">
      <TopBar />
      {phase === 'boot' && (
        <div className="flex h-[60vh] items-center justify-center text-ink-mute"><Loader2 className="animate-spin" /></div>
      )}
      {phase === 'welcome' && <Welcome />}
      {phase === 'interview' && state?.question && <Interview state={state} />}
      {phase === 'review' && state && <Review state={state} />}
      {phase === 'generating' && state && <Generating state={state} />}
    </div>
  )
}
