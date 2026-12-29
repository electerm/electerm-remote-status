const origin = 'https://remote.electerm.org/api/status'
const states = new Set(['operational', 'sessions_full', 'invitations_full', 'degraded',
  'checking', 'quota_exhausted', 'meter_unavailable'])
const relayStates = new Set(['operational', 'unmonitored', 'checking', 'unavailable'])

function count (n, min = 0) {
  if (!Number.isSafeInteger(n) || n < min) throw Error('Invalid count')
  return n
}

// Reconstruct the response so a future broker field cannot become public here.
export function normalize (source, now = Date.now()) {
  const { status, checkedAt, relayTls, sessions, invitations, traffic } = source
  const timestamp = Date.parse(checkedAt)
  if (!states.has(status) || !relayStates.has(relayTls) ||
    !Number.isFinite(timestamp) || Math.abs(timestamp - now) > 60000) throw Error('Invalid snapshot')
  const { active, capacity, maxSeconds } = sessions
  if (active > capacity || invitations.waiting > invitations.capacity) throw Error('Bad capacity')
  const result = {
    status, checkedAt: new Date(timestamp).toISOString(), relayTls,
    sessions: { active: count(active), capacity: count(capacity, 1), maxSeconds: count(maxSeconds, 1) },
    invitations: {
      waiting: count(invitations.waiting),
      capacity: count(invitations.capacity, 1),
      maxSeconds: count(invitations.maxSeconds, 1)
    },
    traffic: null
  }
  if (traffic !== null) {
    const { limitBytes, usedBytes, resetsAt } = traffic
    if (usedBytes > limitBytes || (usedBytes === null) !== (status === 'meter_unavailable')) throw Error('Bad quota')
    result.traffic = {
      limitBytes: count(limitBytes, 1),
      usedBytes: usedBytes === null ? null : count(usedBytes),
      resetsAt: new Date(resetsAt).toISOString()
    }
  }
  return result
}

async function readStatus () {
  // Never forward cookies, client headers, query strings or redirects.
  const response = await fetch(origin, {
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
    cf: { cacheEverything: true, cacheTtlByStatus: { 200: 10, '300-599': 0 } }
  })
  if (response.status !== 200 || !response.headers.get('Content-Type')?.startsWith('application/json')) {
    throw Error('Origin unavailable')
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let data = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) return normalize(JSON.parse(data + decoder.decode()))
    if (data.length + value.byteLength > 4096) {
      await reader.cancel()
      throw Error('Unexpected payload')
    }
    data += decoder.decode(value, { stream: true })
  }
}

export default {
  async fetch (request, env) {
    const path = new URL(request.url).pathname
    if (path !== '/api/status') return env.ASSETS.fetch(request)
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS'
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, HEAD, OPTIONS' } })
    }
    let data
    try {
      data = await readStatus()
    } catch {
      console.warn({ event: 'remote_status_unavailable' })
      data = { status: 'unavailable', checkedAt: new Date().toISOString() }
    }
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(data), {
      status: data.status === 'unavailable' ? 503 : 200, headers
    })
  }
}
