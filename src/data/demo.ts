// 演示数据：仅在无上游 key 且 ESPN 也失败时使用。
// 必须整批标为 demo，绝不与真实数据混在同一列表，绝不冒充真实比分。
import type { FootballMatch } from '../types'

function at(hour: number, minute: number): string {
  const d = new Date()
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

export const DEMO_MATCHES: FootballMatch[] = [
  {
    id: 'demo-1', homeTeam: { id: 'demo-ars', name: '阿森纳', shortName: 'ARS' },
    awayTeam: { id: 'demo-mci', name: '曼城', shortName: 'MCI' },
    homeScore: 2, awayScore: 1, status: 'LIVE', minute: "67'",
    startTime: at(20, 0), leagueCode: 'PL', leagueName: '英格兰超级联赛', leagueSlug: 'eng.1', source: 'demo',
  },
  {
    id: 'demo-2', homeTeam: { id: 'demo-rma', name: '皇家马德里', shortName: 'RMA' },
    awayTeam: { id: 'demo-bar', name: '巴塞罗那', shortName: 'BAR' },
    homeScore: null, awayScore: null, status: 'UPCOMING', minute: null,
    startTime: at(22, 30), leagueCode: 'PD', leagueName: '西班牙甲级联赛', leagueSlug: 'esp.1', source: 'demo',
  },
  {
    id: 'demo-3', homeTeam: { id: 'demo-bay', name: '拜仁慕尼黑', shortName: 'BAY' },
    awayTeam: { id: 'demo-dor', name: '多特蒙德', shortName: 'DOR' },
    homeScore: 3, awayScore: 0, status: 'FINISHED', minute: '全场结束',
    startTime: at(17, 30), leagueCode: 'BL1', leagueName: '德国甲级联赛', leagueSlug: 'ger.1', source: 'demo',
  },
  {
    id: 'demo-4', homeTeam: { id: 'demo-int', name: '国际米兰', shortName: 'INT' },
    awayTeam: { id: 'demo-juv', name: '尤文图斯', shortName: 'JUV' },
    homeScore: 1, awayScore: 1, status: 'LIVE', minute: "54'",
    startTime: at(19, 45), leagueCode: 'SA', leagueName: '意大利甲级联赛', leagueSlug: 'ita.1', source: 'demo',
  },
  {
    id: 'demo-5', homeTeam: { id: 'demo-psg', name: '巴黎圣日耳曼', shortName: 'PSG' },
    awayTeam: { id: 'demo-mar', name: '马赛', shortName: 'MAR' },
    homeScore: null, awayScore: null, status: 'UPCOMING', minute: null,
    startTime: at(23, 0), leagueCode: 'FL1', leagueName: '法国甲级联赛', leagueSlug: 'fra.1', source: 'demo',
  },
  {
    id: 'demo-6', homeTeam: { id: 'demo-liv', name: '利物浦', shortName: 'LIV' },
    awayTeam: { id: 'demo-che', name: '切尔西', shortName: 'CHE' },
    homeScore: 0, awayScore: 2, status: 'FINISHED', minute: '全场结束',
    startTime: at(15, 0), leagueCode: 'PL', leagueName: '英格兰超级联赛', leagueSlug: 'eng.1', source: 'demo',
  },
]
