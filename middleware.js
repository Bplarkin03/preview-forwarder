import { next, waitUntil } from '@vercel/functions'

const dashboard = 'https://forge-qr-df28.alivebow25.chatgpt.site'
export const config = { matcher: '/:slug' }

export default function middleware(request) {
  const url = new URL(request.url)
  if (url.hostname !== 'preview.digitalforge.ink' || request.method !== 'GET') return next()
  const slug = url.pathname.slice(1).replace(/\/$/, '')
  const key = process.env.DF_VISIT_KEY
  const headers = request.headers
  const send = async path => {
    const res = await fetch(dashboard + '/api/visits/record?slug=' + encodeURIComponent(path), {
      method: 'POST', redirect: 'error', headers: { 'X-Forge-Visit': key },
      signal: AbortSignal.timeout(6000)
    })
    if (!res.ok || !(await res.json()).ok) throw Error('Visit delivery failed')
  }
  if (slug === 'df-tracking-check') {
    const options = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': dashboard }
    if (!key || headers.get('origin') !== dashboard) return new Response('Unavailable', { status: 403, headers: options })
    return send('').then(() => new Response('Connected', { headers: options }))
      .catch(() => new Response('Unavailable', { status: 503, headers: options }))
  }
  if (!key || !/^[a-z0-9-]{1,160}$/.test(slug) || url.searchParams.has('df_skip')) return next()
  if (!headers.get('accept')?.includes('text/html') ||
      !headers.get('user-agent') || /bot|crawler|spider|slurp|preview|headless|facebookexternalhit|whatsapp/i.test(headers.get('user-agent')) ||
      /prefetch|prerender/i.test([headers.get('purpose'), headers.get('sec-purpose')].join(' ')) ||
      (headers.has('sec-fetch-dest') && headers.get('sec-fetch-dest') !== 'document')) return next()
  waitUntil(send(slug).catch(() => console.warn('Visit delivery failed')))
  return next()
}
