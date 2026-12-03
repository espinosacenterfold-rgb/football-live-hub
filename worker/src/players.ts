// Worker 侧播放器配置副本：与 src/config/players.ts 内容一致。
// 站内嵌入实测（2026-12-03，查响应头）：UEFA.tv、DAZN 可框内打开；
// OneFootball 返回 X-Frame-Options: DENY，只能外链；FIFA+ 已并入 DAZN，走外链。
// 不编造任何具体比赛的 embed URL。
export interface PlayerEntry {
  id: string
  name: string
  provider: string
  embedUrl: string | null
  externalUrl: string
  embedAllowed: boolean
  note: string
  leagues: string[]
}

export const PLAYER_ENTRIES: PlayerEntry[] = [
  {
    id: 'fifa-plus', name: 'FIFA+（DAZN 内）', provider: 'FIFA',
    embedUrl: null, externalUrl: 'https://www.plus.fifa.com/', embedAllowed: false,
    note: 'FIFA 官方免费平台，现已并入 DAZN；在原站免费注册后观看。', leagues: ['*'],
  },
  {
    id: 'uefa-tv', name: 'UEFA.tv', provider: 'UEFA',
    embedUrl: 'https://www.uefa.tv/live', externalUrl: 'https://www.uefa.tv/', embedAllowed: true,
    note: '欧足联官方直播页，站内框内打开；青年赛、女足、集锦为主，登录 / 地区限制在框内照常生效。',
    leagues: ['CL', 'EL', 'ECL', 'EC', 'uefa.champions', 'uefa.europa', 'uefa.euro'],
  },
  {
    id: 'onefootball', name: 'OneFootball', provider: 'OneFootball',
    embedUrl: null, externalUrl: 'https://onefootball.com/', embedAllowed: false,
    note: '比分、集锦很全；不持有英超直播版权，直播仅限其有版权的少数联赛。该站禁止被嵌入，只能点外链去原站看。', leagues: ['*'],
  },
  {
    id: 'dazn-free', name: 'DAZN 免费档', provider: 'DAZN',
    embedUrl: 'https://www.dazn.com/', externalUrl: 'https://www.dazn.com/', embedAllowed: true,
    note: '站内框内打开，免费注册 / 登录 / 订阅在框内完成；免费场次按国家不同，各国免费场次不同。',
    leagues: ['PD', 'SA', 'DED', 'esp.1', 'ita.1', 'ned.1'],
  },
]
