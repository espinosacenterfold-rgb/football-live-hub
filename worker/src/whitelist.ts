// 白名单：与 src/config/players.ts 保持一致，改一处要改两处。
// 只有这些域名的 embed URL 才会被 /api/players 返回；其余一律过滤。
export const ALLOWED_EMBED_ORIGINS = [
  'plus.fifa.com',
  'www.uefa.tv',
  'onefootball.com',
  'dazn.com',
  'www.youtube.com',
  'www.youtube-nocookie.com',
] as const

export function isAllowedEmbedUrl(url: string | null): boolean {
  if (!url) return false
  try {
    return (ALLOWED_EMBED_ORIGINS as readonly string[]).includes(
      new URL(url).hostname.toLowerCase(),
    )
  } catch {
    return false
  }
}
