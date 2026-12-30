export type RunStats = { id: string; name: string; progress: number; deaths: number; checkpoints: number; ticks: number; complete: boolean; history: boolean; ended: boolean; active: boolean; outcome: 'ongoing' | 'gameover' | 'abandoned' | 'complete' }
const number = (x: unknown, max: number) => Number.isInteger(x) && Number(x) >= 0 && Number(x) <= max
export function readStats(value: unknown): RunStats | null {
  if (!value || typeof value !== 'object') return null
  const v = value as RunStats
  if (typeof v.id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(v.id) || typeof v.name !== 'string' || !number(v.progress,25) || !number(v.deaths,100000) || !number(v.checkpoints,100000) || !number(v.ticks,120 * 60 * 60 * 1000)) return null
  return {id:v.id, name:cleanName(v.name), progress:v.progress, deaths:v.deaths, checkpoints:v.checkpoints, ticks:v.ticks, complete:v.complete === true && v.progress === 25, history:v.history === true, ended:v.ended === true, active:v.active === true, outcome: ['ongoing','gameover','abandoned','complete'].includes(v.outcome) ? v.outcome : (v.complete ? 'complete' : 'ongoing')}
}
export const cleanName = (name: string) => name.toUpperCase().replace(/[^A-Z0-9 ]/g,'').slice(0,12).trim() || 'PLAYER'
export function newStats(name: string, history = true): RunStats {
  return {id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`,name:cleanName(name),progress:0,deaths:0,checkpoints:0,ticks:0,complete:false,history,ended:false,active:false,outcome:'ongoing'}
}
export function ranking(records: RunStats[]) {
  return [...records].filter(r=>r.history).sort((a,b)=>b.progress-a.progress || a.deaths-b.deaths || a.ticks-b.ticks)
}
export function saveRecord(records: RunStats[], run: RunStats) {
  const all = [{...run}, ...records.filter(r=>r.id!==run.id)]
  const complete = all.filter(r => r.history && r.complete)
  const fastest = [...complete].sort((a,b) => a.ticks-b.ticks)[0]
  const noCheckpoint = complete.find(r => r.checkpoints === 0)
  const selected = [all[0], fastest, noCheckpoint, ...ranking(all), ...all].filter((r): r is RunStats => !!r)
  return selected.filter((r,i) => selected.findIndex(x => x.id === r.id) === i).slice(0,100)
}

export const checkpointFree = (records: RunStats[]) => records.some(r => r.history && r.complete && r.checkpoints === 0)
