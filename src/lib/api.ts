// 前端数据层：只调本站 Worker /api/*，绝不直接调 football-data.org，
// 更不把 API key 放进前端代码。
import type { FootballMatch, MatchesResponse, PlayerEntry, StandingRow, ScorerRow } from '../types'
import { DEMO_MATCHES } from '../data/demo'

export interface TableData {
  demo: boolean
  source: string
  competition: string
  standings: StandingRow[]
  scorers: ScorerRow[]
  updatedAt: string
  note?: string
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return (await r.json()) as T
}

function toDemoResponse(): MatchesResponse {
  const today = new Date().toISOString().slice(0, 10)
  return {
    demo: true,
    source: 'demo',
    date: today,
    count: DEMO_MATCHES.length,
    liveCount: DEMO_MATCHES.filter((m) => m.status === 'LIVE').length,
    updatedAt: new Date().toISOString(),
    matches: DEMO_MATCHES,
  }
}

export async function fetchMatches(date: string): Promise<MatchesResponse> {
  try {
    return await getJson<MatchesResponse>(`/api/matches?date=${date}`)
  } catch {
    // Worker 未启动 / 离线：回退演示数据，并明确标注 demo:true。
    return toDemoResponse()
  }
}

export async function fetchLive(): Promise<MatchesResponse> {
  try {
    return await getJson<MatchesResponse>('/api/live')
  } catch {
    return toDemoResponse()
  }
}

export async function fetchPlayers(matchId: string): Promise<PlayerEntry[]> {
  try {
    const r = await getJson<{ entries: PlayerEntry[] }>(`/api/players?matchId=${encodeURIComponent(matchId)}`)
    return r.entries
  } catch {
    return []
  }
}

export async function fetchTables(competition: string): Promise<TableData | null> {
  try {
    return await getJson<TableData>(`/api/standings?competition=${encodeURIComponent(competition)}`)
  } catch {
    return null
  }
}

export function filterMatches(
  matches: FootballMatch[],
  tab: 'LIVE' | 'UPCOMING' | 'FINISHED' | 'ALL',
  league: string,
  query: string,
): FootballMatch[] {
  const q = query.trim().toLowerCase()
  return matches.filter((m) => {
    if (tab === 'LIVE' && m.status !== 'LIVE') return false
    if (tab === 'UPCOMING' && m.status !== 'UPCOMING' && m.status !== 'SCHEDULED') return false
    if (tab === 'FINISHED' && m.status !== 'FINISHED') return false
    if (league !== 'ALL' && m.leagueCode !== league && m.leagueSlug !== league) return false
    if (q && ![m.homeTeam.name, m.awayTeam.name, m.leagueName].join(' ').toLowerCase().includes(q)) return false
    return true
  })
}

export function formatKickoff(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
}
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' })
}
