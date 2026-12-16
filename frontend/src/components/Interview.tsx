import { AnimatePresence, motion } from 'framer-motion'
import { Eye, X } from 'lucide-react'
import { useState } from 'react'
import type { InterviewState } from '../lib/types'
import { DnaPanel } from './DnaPanel'
import { LivePreview } from './LivePreview'
import { ProgressRail } from './ProgressRail'
import { QuestionStage } from './QuestionStage'

export function Interview({ state }: { state: InterviewState }) {
  const [sheet, setSheet] = useState(false)
  const pct = Math.round((state.answered_count / state.total) * 100)

  return (
    <div className="mx-auto max-w-[1600px] px-5 pb-16 pt-6 lg:px-8 lg:pt-10">
      {/* Mobile progress */}
      <div className="mb-6 h-1 overflow-hidden rounded-full bg-line lg:hidden">
        <div className="h-full bg-ink transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      <div className="flex gap-10 xl:gap-14">
        <ProgressRail state={state} />

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-[680px] xl:pt-4">
            <QuestionStage state={state} />
          </div>
        </main>

        <aside className="sticky top-[88px] hidden h-fit w-[420px] shrink-0 lg:block 2xl:w-[480px]">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[13px] font-medium text-ink-soft">Your site, building live</div>
            <div className="text-[12px] text-ink-faint">Updates as you answer</div>
          </div>
          <LivePreview state={state} />
          <DnaPanel state={state} compact />
        </aside>
      </div>

      {/* Mobile preview */}
      <button onClick={() => setSheet(true)} className="btn-primary fixed bottom-5 right-5 z-30 shadow-lift lg:hidden">
        <Eye size={16} /> Preview
      </button>
      <AnimatePresence>
        {sheet && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm lg:hidden" onClick={() => setSheet(false)}>
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-3xl bg-paper p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[14px] font-medium">Live preview</span>
                <button onClick={() => setSheet(false)} className="rounded-full p-2 hover:bg-black/5"><X size={18} /></button>
              </div>
              <LivePreview state={state} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
