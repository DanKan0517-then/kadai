import { Camera, Croissant, Dumbbell, GraduationCap, Scissors, Sparkles, Stethoscope, Store, Wrench, type LucideProps } from 'lucide-react'

const MAP = {
  croissant: Croissant,
  dumbbell: Dumbbell,
  scissors: Scissors,
  stethoscope: Stethoscope,
  store: Store,
  wrench: Wrench,
  'graduation-cap': GraduationCap,
  camera: Camera,
  sparkles: Sparkles,
} as const

export function ArchetypeIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = MAP[name as keyof typeof MAP] ?? Sparkles
  return <Icon {...props} />
}
