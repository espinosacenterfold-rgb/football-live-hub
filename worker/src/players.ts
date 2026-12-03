// Worker 侧播放器配置副本：与 src/config/players.ts 内容一致。
// v1 全部为外链型（embedUrl 为 null），不编造任何具体比赛的 embed URL。
// 管理员新增可嵌入源时，两处要同步改，并确认域名在白名单内。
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
    embedUrl: null, externalUrl: 'https://www.uefa.tv/', embedAllowed: false,
    note: '欧足联官方：青年赛、女足、集锦为主。',
    leagues: ['CL', 'EL', 'ECL', 'EC', 'uefa.champions', 'uefa.europa', 'uefa.euro'],
  },
  {
    id: 'onefootball', name: 'OneFootball', provider: 'OneFootball',
    embedUrl: null, externalUrl: 'https://onefootball.com/', embedAllowed: false,
    note: '比分、集锦很全；不持有英超直播版权，直播仅限其有版权的少数联赛。', leagues: ['*'],
  },
  {
    id: 'dazn-free', name: 'DAZN 免费档', provider: 'DAZN',
    embedUrl: null, externalUrl: 'https://www.dazn.com/', embedAllowed: false,
    note: '免费注册后看精选场次；完整赛季需订阅，各国免费场次不同。',
    leagues: ['PD', 'SA', 'DED', 'esp.1', 'ita.1', 'ned.1'],
  },
]
