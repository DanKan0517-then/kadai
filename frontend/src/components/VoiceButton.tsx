import { Loader2, Mic, Square } from 'lucide-react'
import { useRef, useState } from 'react'
import { api } from '../lib/api'
import { useStore } from '../store'

type SR = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: (e: any) => void; onerror: (e: any) => void; onend: () => void }
const SpeechRec: (new () => SR) | undefined = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined

/**
 * Tap to talk, tap to stop.
 * With a Groq key on the server: records audio and transcribes with Whisper (best for Indian English).
 * Without one: falls back to the browser's built-in speech recognition (Chrome, Edge, Safari).
 */
export function VoiceButton({ onText, size = 'md', dark = false }: { onText: (t: string) => void; size?: 'md' | 'lg'; dark?: boolean }) {
  const aiMode = useStore((s) => s.aiMode)
  const [stage, setStage] = useState<'idle' | 'rec' | 'busy'>('idle')
  const [err, setErr] = useState<string | null>(null)
  const rec = useRef<MediaRecorder | null>(null)
  const sr = useRef<SR | null>(null)
  const chunks = useRef<Blob[]>([])
  const useWhisper = aiMode === 'groq' && typeof MediaRecorder !== 'undefined'
  const disabled = !useWhisper && !SpeechRec

  const startWhisper = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const r = new MediaRecorder(stream)
    chunks.current = []
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
    r.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop())
      setStage('busy')
      try {
        const { text } = await api.transcribe(new Blob(chunks.current, { type: r.mimeType || 'audio/webm' }))
        if (text) onText(text)
      } catch (e) {
        setErr((e as Error).message)
      }
      setStage('idle')
    }
    r.start()
    rec.current = r
    setStage('rec')
  }

  const startBrowser = () => {
    const r = new SpeechRec!()
    r.lang = 'en-IN'
    r.interimResults = false
    r.continuous = false
    let said = ''
    r.onresult = (e) => { said = Array.from(e.results as ArrayLike<any>).map((x: any) => x[0].transcript).join(' ') }
    r.onerror = (e) => { setErr(e.error === 'not-allowed' ? 'Microphone permission was blocked.' : "Didn't catch that. Try again?") }
    r.onend = () => { setStage('idle'); if (said.trim()) onText(said.trim()) }
    r.start()
    sr.current = r
    setStage('rec')
  }

  const start = async () => {
    setErr(null)
    try {
      if (useWhisper) await startWhisper()
      else startBrowser()
    } catch {
      setErr('Microphone permission was blocked.')
      setStage('idle')
    }
  }
  const stop = () => (useWhisper ? rec.current?.stop() : sr.current?.stop())

  const dim = size === 'lg' ? 'h-11 w-11' : 'h-10 w-10'
  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled || stage === 'busy'}
        title={disabled ? 'Voice input is not supported in this browser' : stage === 'rec' ? 'Stop and use what I said' : 'Speak instead of typing'}
        onClick={() => (stage === 'rec' ? stop() : start())}
        className={`relative flex ${dim} shrink-0 items-center justify-center rounded-full transition ${stage === 'rec' ? 'bg-ember text-white' : dark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-paper text-ink-soft hover:bg-line'} disabled:cursor-not-allowed disabled:opacity-40`}
      >
        {stage === 'rec' && <span className="absolute inset-0 animate-pulseRing rounded-full bg-ember" />}
        {stage === 'busy' ? <Loader2 size={17} className="animate-spin" /> : stage === 'rec' ? <Square size={14} fill="currentColor" /> : <Mic size={18} />}
      </button>
      {err && <div className="absolute bottom-full right-0 mb-2 w-56 rounded-lg bg-ink px-3 py-2 text-[12px] text-white shadow-lift">{err}</div>}
    </div>
  )
}
