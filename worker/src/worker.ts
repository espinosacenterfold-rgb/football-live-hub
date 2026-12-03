// FOOTY Worker：/api/* 动态接口 + 其余请求交给 Static Assets。
// 安全要点：football-data.org 的 key 只在 Worker 侧用（X-Auth-Token 请求头），
// 绝不返回给浏览器、绝不写进前端代码。浏览器只调本站 /api/*。
// 缓存：进程内 60 秒缓存（+ 可选 KV，见 wrangler.toml；不配 KV 也能运行），
// 一个缓存窗口内只向上游请求一次，所有访客共享缓存结果。
import { isAllowedEmbedUrl } from './whitelist'
import { PLAYER_ENTRIES } from './players'

interface KV {
  get(key: string): Promise<string | null>
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>
}
interface Env {
  FOOTBALL_DATA_API_TOKEN?: string
  DATA_SOURCE?: string
  FOOTY_KV?: KV
  ASSETS: { fetch(req: Request): Promise<Response> }
}

type Status = 'LIVE' | 'UPCOMING' | 'FINISHED' | 'SCHEDULED' | 'UNKNOWN'
interface Team { id: string; name: string; shortName?: string; crest?: string }
interface Match {
  id: string; homeTeam: Team; awayTeam: Team
  homeScore: number | null; awayScore: number | null
  status: Status; minute: string | null; startTime: string
  leagueCode: string; leagueName: string; leagueSlug: string
  source: 'espn' | 'football-data' | 'demo'; venue?: string
}

const CACHE_TTL_MS = 60_000
const cache = new Map<string, { exp: number; body: string }>()

// ESPN 公开比分的联赛 slug（非官方接口，无需 key，端点可能变化，不能硬依赖）。
const ESPN_LEAGUES: Array<{ slug: string; name: string; code: string }> = [
  { slug: 'eng.1', name: '英格兰超级联赛', code: 'PL' },
  { slug: 'eng.2', name: '英格兰冠军联赛', code: 'ELC' },
  { slug: 'esp.1', name: '西班牙甲级联赛', code: 'PD' },
  { slug: 'ita.1', name: '意大利甲级联赛', code: 'SA' },
  { slug: 'ger.1', name: '德国甲级联赛', code: 'BL1' },
  { slug: 'fra.1', name: '法国甲级联赛', code: 'FL1' },
  { slug: 'ned.1', name: '荷兰甲级联赛', code: 'DED' },
  { slug: 'por.1', name: '葡萄牙甲级联赛', code: 'PPL' },
  { slug: 'bra.1', name: '巴西甲级联赛', code: 'BSA' },
  { slug: 'uefa.champions', name: '欧洲冠军联赛', code: 'CL' },
  { slug: 'uefa.europa', name: '欧联杯', code: 'EL' },
  { slug: 'uefa.europa.conf', name: '欧协联', code: 'ECL' },
  { slug: 'usa.1', name: '美国职业大联盟', code: 'MLS' },
]
// football-data.org 免费版 12 项赛事代码。
const FD_CODES = ['CL', 'PL', 'ELC', 'BL1', 'SA', 'PD', 'FL1', 'DED', 'PPL', 'BSA', 'WC', 'EC']

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30' },
  })
}

async function cached(env: Env, key: string, loader: () => Promise<string>): Promise<string> {
  const now = Date.now()
  const hit = cache.get(key)
  if (hit && hit.exp > now) return hit.body
  if (env.FOOTY_KV) {
    try {
      const kv = await env.FOOTY_KV.get(key)
      if (kv) { cache.set(key, { exp: now + CACHE_TTL_MS, body: kv }); return kv }
    } catch { /* KV 不可用时退回进程内缓存 */ }
  }
  const body = await loader()
  cache.set(key, { exp: now + CACHE_TTL_MS, body })
  if (env.FOOTY_KV) {
    try { await env.FOOTY_KV.put(key, body, { expirationTtl: 60 }) } catch { /* 忽略 */ }
  }
  return body
}

function demoMatches(): Match[] {
  const at = (h: number, m: number) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString() }
  const t = (id: string, name: string, s: string): Team => ({ id, name, shortName: s })
  return [
    { id: 'demo-1', homeTeam: t('demo-ars', '阿森纳', 'ARS'), awayTeam: t('demo-mci', '曼城', 'MCI'), homeScore: 2, awayScore: 1, status: 'LIVE', minute: "67'", startTime: at(20, 0), leagueCode: 'PL', leagueName: '英格兰超级联赛', leagueSlug: 'eng.1', source: 'demo' },
    { id: 'demo-2', homeTeam: t('demo-rma', '皇家马德里', 'RMA'), awayTeam: t('demo-bar', '巴塞罗那', 'BAR'), homeScore: null, awayScore: null, status: 'UPCOMING', minute: null, startTime: at(22, 30), leagueCode: 'PD', leagueName: '西班牙甲级联赛', leagueSlug: 'esp.1', source: 'demo' },
    { id: 'demo-3', homeTeam: t('demo-bay', '拜仁慕尼黑', 'BAY'), awayTeam: t('demo-dor', '多特蒙德', 'DOR'), homeScore: 3, awayScore: 0, status: 'FINISHED', minute: '全场结束', startTime: at(17, 30), leagueCode: 'BL1', leagueName: '德国甲级联赛', leagueSlug: 'ger.1', source: 'demo' },
    { id: 'demo-4', homeTeam: t('demo-int', '国际米兰', 'INT'), awayTeam: t('demo-juv', '尤文图斯', 'JUV'), homeScore: 1, awayScore: 1, status: 'LIVE', minute: "54'", startTime: at(19, 45), leagueCode: 'SA', leagueName: '意大利甲级联赛', leagueSlug: 'ita.1', source: 'demo' },
    { id: 'demo-5', homeTeam: t('demo-psg', '巴黎圣日耳曼', 'PSG'), awayTeam: t('demo-mar', '马赛', 'MAR'), homeScore: null, awayScore: null, status: 'UPCOMING', minute: null, startTime: at(23, 0), leagueCode: 'FL1', leagueName: '法国甲级联赛', leagueSlug: 'fra.1', source: 'demo' },
    { id: 'demo-6', homeTeam: t('demo-liv', '利物浦', 'LIV'), awayTeam: t('demo-che', '切尔西', 'CHE'), homeScore: 0, awayScore: 2, status: 'FINISHED', minute: '全场结束', startTime: at(15, 0), leagueCode: 'PL', leagueName: '英格兰超级联赛', leagueSlug: 'eng.1', source: 'demo' },
  ]
}

function demoResponse(date: string) {
  const matches = demoMatches()
  return { demo: true, source: 'demo', date, count: matches.length, liveCount: matches.filter((m) => m.status === 'LIVE').length, updatedAt: new Date().toISOString(), matches }
}

function espnStatus(state: string): Status {
  if (state === 'in') return 'LIVE'
  if (state === 'post') return 'FINISHED'
  return 'UPCOMING'
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseEspn(data: any, league: { slug: string; name: string; code: string }): Match[] {
  const out: Match[] = []
  for (const ev of data?.events ?? []) {
    const comp = ev?.competitions?.[0]
    if (!comp) continue
    const comps = comp.competitors ?? []
    const home = comps.find((c: { homeAway: string }) => c.homeAway === 'home')
    const away = comps.find((c: { homeAway: string }) => c.homeAway === 'away')
    if (!home || !away) continue
    const state = comp.status?.type?.state as string | undefined
    const score = (c: { score?: string }) => (c.score == null ? null : Number(c.score))
    out.push({
      id: `espn-${ev.id}`,
      homeTeam: { id: String(home.id ?? home.team?.id ?? ''), name: home.team?.displayName ?? home.team?.shortDisplayName ?? '主队', shortName: home.team?.abbreviation },
      awayTeam: { id: String(away.id ?? away.team?.id ?? ''), name: away.team?.displayName ?? away.team?.shortDisplayName ?? '客队', shortName: away.team?.abbreviation },
      homeScore: score(home), awayScore: score(away),
      status: espnStatus(state ?? ''),
      minute: comp.status?.displayClock ?? comp.status?.type?.detail ?? null,
      startTime: ev.date,
      leagueCode: league.code, leagueName: league.name, leagueSlug: league.slug,
      source: 'espn', venue: comp.venue?.fullName,
    })
  }
  return out
}

async function fetchEspn(date: string): Promise<Match[]> {
  const yyyymmdd = date.replace(/-/g, '')
  const results = await Promise.allSettled(
    ESPN_LEAGUES.map(async (league) => {
      const r = await fetch(
        `https://site.api.espn.com/apis/site/v2/sports/soccer/${league.slug}/scoreboard?dates=${yyyymmdd}`,
        { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) },
      )
      if (!r.ok) throw new Error(`ESPN ${league.slug} HTTP ${r.status}`)
      return parseEspn(await r.json(), league)
    }),
  )
  // 区分“上游失败”和“当天确实没比赛”：只要任一联赛成功返回（哪怕 0 场），
  // 就是一次成功的真实查询，返回真实空列表，不要谎报演示数据。
  const anySucceeded = results.some((r) => r.status === 'fulfilled')
  if (!anySucceeded) throw new Error('ESPN failed for all leagues')
  const all = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
  return all.sort((a, b) => a.startTime.localeCompare(b.startTime))
}

function fdStatus(s: string): Status {
  if (['IN_PLAY', 'PAUSED'].includes(s)) return 'LIVE'
  if (['FINISHED', 'AWARDED'].includes(s)) return 'FINISHED'
  if (['SCHEDULED', 'TIMED', 'POSTPONED', 'SUSPENDED', 'CANCELLED'].includes(s)) return 'UPCOMING'
  return 'UNKNOWN'
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseFd(data: any): Match[] {
  return (data?.matches ?? []).map((m: any): Match => ({
    id: `fd-${m.id}`,
    homeTeam: { id: String(m.homeTeam?.id ?? ''), name: m.homeTeam?.name ?? '主队', shortName: m.homeTeam?.shortName, crest: m.homeTeam?.crest ?? undefined },
    awayTeam: { id: String(m.awayTeam?.id ?? ''), name: m.awayTeam?.name ?? '客队', shortName: m.awayTeam?.shortName, crest: m.awayTeam?.crest ?? undefined },
    homeScore: m.score?.fullTime?.home ?? null,
    awayScore: m.score?.fullTime?.away ?? null,
    status: fdStatus(m.status ?? ''),
    minute: m.minute != null ? `${m.minute}'` : m.status === 'PAUSED' ? '中场休息' : null,
    startTime: m.utcDate,
    leagueCode: m.competition?.code ?? '',
    leagueName: m.competition?.name ?? '',
    leagueSlug: m.competition?.code ?? '',
    source: 'football-data',
  }))
}

async function fetchFd(env: Env, date: string): Promise<Match[]> {
  const token = env.FOOTBALL_DATA_API_TOKEN
  if (!token) throw new Error('No football-data.org token configured')
  const r = await fetch(
    `https://api.football-data.org/v4/matches?dateFrom=${date}&dateTo=${date}&competitions=${FD_CODES.join(',')}`,
    { headers: { 'X-Auth-Token': token, accept: 'application/json' }, signal: AbortSignal.timeout(8000) },
  )
  if (!r.ok) throw new Error(`football-data.org HTTP ${r.status}`)
  return parseFd(await r.json())
}

async function handleMatches(env: Env, url: URL): Promise<Response> {
  const date = url.searchParams.get('date') ?? new Date().toISOString().slice(0, 10)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'date must be YYYY-MM-DD' }, 400)
  const source = (env.DATA_SOURCE ?? 'auto').toLowerCase()
  const body = await cached(env, `matches:${date}:${source}`, async () => {
    let matches: Match[] | null = null
    let used: 'espn' | 'football-data' = 'espn'
    try {
      if (source === 'football-data') { matches = await fetchFd(env, date); used = 'football-data' }
      else if (source === 'espn') { matches = await fetchEspn(date); used = 'espn' }
      else {
        try { matches = await fetchEspn(date); used = 'espn' }
        catch { matches = await fetchFd(env, date); used = 'football-data' }
      }
    } catch {
      return JSON.stringify(demoResponse(date))
    }
    const live = matches.filter((m) => m.status === 'LIVE').length
    return JSON.stringify({ demo: false, source: used, date, count: matches.length, liveCount: live, updatedAt: new Date().toISOString(), matches })
  })
  return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30' } })
}

async function handleLive(env: Env): Promise<Response> {
  const today = new Date().toISOString().slice(0, 10)
  const body = await cached(env, `live:${today}`, async () => {
    try {
      const all = await fetchEspn(today)
      const live = all.filter((m) => m.status === 'LIVE')
      return JSON.stringify({ demo: false, source: 'espn', date: today, count: live.length, liveCount: live.length, updatedAt: new Date().toISOString(), matches: live })
    } catch {
      const d = demoResponse(today)
      return JSON.stringify({ ...d, matches: d.matches.filter((m) => m.status === 'LIVE') })
    }
  })
  return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=30' } })
}

async function handleFdTable(env: Env, url: URL, kind: 'standings' | 'scorers'): Promise<Response> {
  const competition = (url.searchParams.get('competition') ?? '').toUpperCase()
  if (!FD_CODES.includes(competition)) {
    return json({ error: `competition must be one of the football-data.org free competitions: ${FD_CODES.join(', ')}`, demo: false, source: 'football-data', competition, standings: [], scorers: [] }, 400)
  }
  if (!env.FOOTBALL_DATA_API_TOKEN) {
    return json({ error: 'standings/scorers require FOOTBALL_DATA_API_TOKEN (football-data.org free token). ESPN public scoreboard does not provide standings.', demo: false, source: 'football-data', competition, standings: [], scorers: [] }, 503)
  }
  const path = kind === 'standings' ? 'standings' : 'scorers'
  const body = await cached(env, `${kind}:${competition}`, async () => {
    const r = await fetch(`https://api.football-data.org/v4/competitions/${competition}/${path}`, {
      headers: { 'X-Auth-Token': env.FOOTBALL_DATA_API_TOKEN as string, accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) throw new Error(`football-data.org HTTP ${r.status}`)
    const data = (await r.json()) as {
      standings?: Array<{ table?: Array<{ position: number; team: { name: string }; playedGames: number; won: number; draw: number; lost: number; goalsFor: number; goalsAgainst: number; points: number }> }>
      scorers?: Array<{ player: { name: string }; team: { name: string }; goals: number; assists: number | null }>
    }
    const standings = (data.standings?.[0]?.table ?? []).map((row) => ({
      position: row.position, team: row.team.name, played: row.playedGames, won: row.won,
      drawn: row.draw, lost: row.lost, goalsFor: row.goalsFor, goalsAgainst: row.goalsAgainst, points: row.points,
    }))
    const scorers = (data.scorers ?? []).map((s) => ({ name: s.player.name, team: s.team.name, goals: s.goals, assists: s.assists ?? null }))
    return JSON.stringify({ demo: false, source: 'football-data', competition, standings, scorers, updatedAt: new Date().toISOString() })
  })
  return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60' } })
}

function handlePlayers(url: URL): Response {
  const matchId = url.searchParams.get('matchId') ?? ''
  // 服务端二次校验：embedUrl 域名不在白名单的一律过滤；embedAllowed 为 false 的只保留外链。
  const entries = PLAYER_ENTRIES.filter((e) => {
    if (e.embedUrl && !isAllowedEmbedUrl(e.embedUrl)) return false
    return true
  }).map((e) => ({ ...e, embedUrl: e.embedAllowed && e.embedUrl ? e.embedUrl : null }))
  return json({ matchId, entries })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    try {
      if (url.pathname === '/api/matches') return await handleMatches(env, url)
      if (url.pathname === '/api/live') return await handleLive(env)
      if (url.pathname === '/api/standings') return await handleFdTable(env, url, 'standings')
      if (url.pathname === '/api/scorers') return await handleFdTable(env, url, 'scorers')
      if (url.pathname === '/api/players') return handlePlayers(url)
      if (url.pathname === '/api/health') {
        return json({ ok: true, dataSource: env.DATA_SOURCE ?? 'auto', hasFootballDataToken: Boolean(env.FOOTBALL_DATA_API_TOKEN), time: new Date().toISOString() })
      }
      // 其余请求交给 Static Assets（前端 SPA）。
      return env.ASSETS.fetch(request)
    } catch (err) {
      return json({ error: 'worker error', detail: err instanceof Error ? err.message : String(err) }, 500)
    }
  },
}
