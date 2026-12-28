import type { Pass } from './orbit'
import { targets, type Target } from './targets'

interface Entry {
  targetId?: number
  target?: string
  time: number
  place: string
  peak: number
  waves: number
}
export interface Diary { total: number; entries: Entry[] }

// v1 entries originally had no target; subsequent versions used a display name.
export function targetId(entry: Entry) {
  if (entry.targetId != null) return entry.targetId
  const name = entry.target
  if (!name) return 25544
  return targets.find(body => [body.name,body.code,body.short].includes(name))?.id
}

export function targetName(entry: Entry) {
  return targets.find(body => body.id === targetId(entry))?.name ?? entry.target ?? '未知目标'
}

export function findEntry(diary: Diary, pass: Pass, place: string, body: Target) {
  return diary.entries.find(entry => targetId(entry) === body.id && entry.place === place
    && Math.abs(entry.time-pass.start) < 120000)
}

export function isDiary(data: Diary | null): data is Diary {
  return !!data && Number.isSafeInteger(data.total) && data.total >= 0 && Array.isArray(data.entries)
    && data.entries.every(e => e && Number.isFinite(e.time) && typeof e.place === 'string'
      && Number.isFinite(e.peak) && Number.isSafeInteger(e.waves))
}
