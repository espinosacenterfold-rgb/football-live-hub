// FOOTY 共享类型：Worker 与前端共用同一份比赛模型。
export type MatchStatus = 'LIVE' | 'UPCOMING' | 'FINISHED' | 'SCHEDULED' | 'UNKNOWN'

export interface Team {
  id: string
  name: string
  shortName?: string
  crest?: string // 仅使用 API 返回的队徽 URL；没有时前端用首字母占位，不热链不明来源图片
}

export interface FootballMatch {
  id: string
  homeTeam: Team
  awayTeam: Team
  homeScore: number | null
  awayScore: number | null
  status: MatchStatus
  minute: string | null // 如 "67'"、"中场休息"、"加时"
  startTime: string // ISO 8601
  leagueCode: string // football-data.org 代码（如 PL）或 ESPN slug（如 eng.1）
  leagueName: string
  leagueSlug: string
  source: 'espn' | 'football-data' | 'demo'
  venue?: string
}

export interface MatchesResponse {
  demo: boolean // true = 演示数据，与真实数据绝不混在同一列表
  source: 'espn' | 'football-data' | 'demo' | 'mixed'
  date: string
  count: number
  liveCount: number
  updatedAt: string
  matches: FootballMatch[]
}

export interface StandingRow {
  position: number
  team: string
  played: number
  won: number
  drawn: number
  lost: number
  goalsFor: number
  goalsAgainst: number
  points: number
}

export interface ScorerRow {
  name: string
  team: string
  goals: number
  assists: number | null
}

// 播放器入口：只允许白名单域名（见 src/config/players.ts 与 worker 白名单）。
export interface PlayerEntry {
  id: string
  name: string
  provider: string
  // 可嵌入时填官方 embed URL；不可嵌入时留空，前端只显示“在原站观看”外链。
  embedUrl: string | null
  externalUrl: string
  embedAllowed: boolean
  note: string
  // 适用联赛代码/ slug，'*' 表示通用
  leagues: string[]
}

export interface PlayersResponse {
  matchId: string
  entries: PlayerEntry[]
}
