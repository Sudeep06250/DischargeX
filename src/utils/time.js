import { TIME_SCALE } from '../data/config'

// Do real timestamps ke beech ka simulated time (milliseconds mein)
export const simMs = (from, to) => Math.max(0, (to - from) * TIME_SCALE)

// Milliseconds ko "45 min" ya "1h 05m" format mein badalta hai
export function fmt(ms) {
  const totalMin = Math.floor(ms / 60000)
  if (totalMin >= 60) {
    return `${Math.floor(totalMin / 60)}h ${String(totalMin % 60).padStart(2, '0')}m`
  }
  return `${totalMin} min`
}