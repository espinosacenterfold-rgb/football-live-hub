// 联赛注册表：诚实覆盖范围。
// football-data.org 免费版只含 12 项赛事（见 README 对比表）；
// ESPN 公开比分覆盖更广，但为非官方接口、端点可能变化，不能硬依赖。
// 前端筛选只列这里注册的联赛，不宣传 API 实际不支持的赛事。
export interface LeagueInfo {
  code: string // football-data.org 代码；无对应代码时用 ESPN slug
  slug: string // ESPN slug
  name: string // 中文名
  nameEn: string
  country: string
  fdFree: boolean // 是否在 football-data.org 免费版 12 项内
}

export const LEAGUES: LeagueInfo[] = [
  { code: 'CL', slug: 'uefa.champions', name: '欧洲冠军联赛', nameEn: 'UEFA Champions League', country: '欧洲', fdFree: true },
  { code: 'PL', slug: 'eng.1', name: '英格兰超级联赛', nameEn: 'Premier League', country: '英格兰', fdFree: true },
  { code: 'ELC', slug: 'eng.2', name: '英格兰冠军联赛', nameEn: 'EFL Championship', country: '英格兰', fdFree: true },
  { code: 'PD', slug: 'esp.1', name: '西班牙甲级联赛', nameEn: 'La Liga', country: '西班牙', fdFree: true },
  { code: 'SA', slug: 'ita.1', name: '意大利甲级联赛', nameEn: 'Serie A', country: '意大利', fdFree: true },
  { code: 'BL1', slug: 'ger.1', name: '德国甲级联赛', nameEn: 'Bundesliga', country: '德国', fdFree: true },
  { code: 'FL1', slug: 'fra.1', name: '法国甲级联赛', nameEn: 'Ligue 1', country: '法国', fdFree: true },
  { code: 'DED', slug: 'ned.1', name: '荷兰甲级联赛', nameEn: 'Eredivisie', country: '荷兰', fdFree: true },
  { code: 'PPL', slug: 'por.1', name: '葡萄牙甲级联赛', nameEn: 'Primeira Liga', country: '葡萄牙', fdFree: true },
  { code: 'BSA', slug: 'bra.1', name: '巴西甲级联赛', nameEn: 'Brazil Serie A', country: '巴西', fdFree: true },
  { code: 'EC', slug: 'uefa.euro', name: '欧洲国家杯', nameEn: 'UEFA European Championship', country: '欧洲', fdFree: true },
  { code: 'WC', slug: 'fifa.world', name: '世界杯', nameEn: 'FIFA World Cup', country: '世界', fdFree: true },
  // 以下仅 ESPN 有公开比分、football-data.org 免费版不含：明确标注，不混进免费 12 项。
  { code: 'EL', slug: 'uefa.europa', name: '欧联杯', nameEn: 'UEFA Europa League', country: '欧洲', fdFree: false },
  { code: 'ECL', slug: 'uefa.europa.conf', name: '欧协联', nameEn: 'UEFA Conference League', country: '欧洲', fdFree: false },
  { code: 'MLS', slug: 'usa.1', name: '美国职业大联盟', nameEn: 'MLS', country: '美国', fdFree: false },
]

export const leagueBySlug = (slug: string): LeagueInfo | undefined =>
  LEAGUES.find((l) => l.slug === slug)
export const leagueByCode = (code: string): LeagueInfo | undefined =>
  LEAGUES.find((l) => l.code === code)
