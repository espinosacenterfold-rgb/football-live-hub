// 播放器白名单（前端 + Worker 共用同一份规则，见 worker/src/whitelist.ts）。
// 原则：只允许官方 / 已获授权 / 明确允许嵌入的来源；
// 绝不接受任意用户提交的 iframe 地址，绝不放盗播流。
// 站内嵌入实测（2026-12-03，查响应头）：
//   UEFA.tv、DAZN 首页无 X-Frame-Options / frame-ancestors 限制，可以框内打开；
//   OneFootball 返回 X-Frame-Options: DENY，禁止被嵌入，只能外链；
//   FIFA+（plus.fifa.com）已 301 跳到 DAZN，仍走外链。
// 框内打开的是官方平台自己的页面（登录 / 付费 / 地区限制在框内照常生效），
// 视频流量仍是浏览器直连官方平台，不经过本站 Worker / 服务器。
// 管理员添加可嵌入源的方法见 README《播放器管理》：
//   1) 拿到官方提供的 embed URL（如 YouTube 官方频道视频的 /embed/ 链接）；
//   2) 在下方 entries 里加一条，embedAllowed 设为 true；
//   3) 确认其域名已在白名单里（否则 Worker /api/players 会直接过滤掉）；
//   4) 提交 GitHub，Cloudflare 自动重新部署。v1 没有管理后台、不做登录。
import type { PlayerEntry } from '../types'

// 允许嵌入的域名白名单（与 worker/src/whitelist.ts 保持一致，改一处要改两处）。
export const ALLOWED_EMBED_ORIGINS = [
  'plus.fifa.com',
  'www.uefa.tv',
  'onefootball.com',
  'dazn.com',
  'www.youtube.com',
  'www.youtube-nocookie.com',
] as const

export function isAllowedEmbedUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return (ALLOWED_EMBED_ORIGINS as readonly string[]).includes(host)
  } catch {
    return false
  }
}

export const PLAYER_ENTRIES: PlayerEntry[] = [
  {
    id: 'fifa-plus', name: 'FIFA+（DAZN 内）', provider: 'FIFA',
    embedUrl: null,
    externalUrl: 'https://www.plus.fifa.com/',
    embedAllowed: false,
    note: 'FIFA 官方免费平台，现已并入 DAZN；在原站免费注册后观看。',
    leagues: ['*'],
  },
  {
    id: 'uefa-tv', name: 'UEFA.tv', provider: 'UEFA',
    embedUrl: 'https://www.uefa.tv/live',
    externalUrl: 'https://www.uefa.tv/',
    embedAllowed: true,
    note: '欧足联官方直播页，站内框内打开；青年赛、女足、集锦为主，登录 / 地区限制在框内照常生效。',
    leagues: ['CL', 'EL', 'ECL', 'EC', 'uefa.champions', 'uefa.europa', 'uefa.euro'],
  },
  {
    id: 'onefootball', name: 'OneFootball', provider: 'OneFootball',
    embedUrl: null,
    externalUrl: 'https://onefootball.com/',
    embedAllowed: false,
    note: '比分、集锦很全；不持有英超直播版权，直播仅限其有版权的少数联赛。该站禁止被嵌入，只能点外链去原站看。',
    leagues: ['*'],
  },
  {
    id: 'dazn-free', name: 'DAZN 免费档', provider: 'DAZN',
    embedUrl: 'https://www.dazn.com/',
    externalUrl: 'https://www.dazn.com/',
    embedAllowed: true,
    note: '站内框内打开，免费注册 / 登录 / 订阅在框内完成；免费场次按国家不同，各国免费场次不同。',
    leagues: ['PD', 'SA', 'DED', 'esp.1', 'ita.1', 'ned.1'],
  },
]

// 示例（注释掉的模板，不要直接启用）：
// {
//   id: 'youtube-official-example', name: '官方 YouTube 频道', provider: 'YouTube',
//   embedUrl: 'https://www.youtube-nocookie.com/embed/<官方视频ID>',
//   externalUrl: 'https://www.youtube.com/watch?v=<官方视频ID>',
//   embedAllowed: true, note: '仅限官方频道发布的、允许嵌入的视频。', leagues: ['*'],
// }
