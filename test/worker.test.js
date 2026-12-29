import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from '../src/worker.js'

const snapshot = {
  status: 'operational', checkedAt: new Date().toISOString(), relayTls: 'operational',
  sessions: { active: 2, capacity: 10, maxSeconds: 300 },
  invitations: { waiting: 3, capacity: 100, maxSeconds: 600 },
  traffic: { limitBytes: 100e9, usedBytes: 1e9, resetsAt: new Date(Date.now() + 60000).toISOString() }
}
const api = (method = 'GET') => worker.fetch(new Request('https://remote-status.electerm.org/api/status?q=secret', { method }))

test('read-only public API filters fields and only fetches the fixed origin', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({
    ...snapshot, secret: 'private', sessions: { ...snapshot.sessions, room: 'private' }
  }))
  const response = await api()
  assert.deepEqual(await response.json(), snapshot)
  assert.equal(fetch.mock.calls[0].arguments[0], 'https://remote.electerm.org/api/status')
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*')
  assert.equal(await (await api('HEAD')).text(), '')
  assert.equal((await api('POST')).status, 405)
  assert.equal((await api('OPTIONS')).status, 204)
  assert.equal(fetch.mock.callCount(), 2)
})

test('capacity and metering failures remain usable status reports', async t => {
  for (const status of ['sessions_full', 'invitations_full', 'quota_exhausted', 'degraded', 'meter_unavailable']) {
    const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({
      ...snapshot, status,
      traffic: { ...snapshot.traffic, usedBytes: status === 'meter_unavailable' ? null : 100e9 }
    }))
    assert.equal((await (await api()).json()).status, status)
    mock.mock.restore()
  }
})

test('timeouts, redirects, oversized bodies and stale or invalid data never report healthy', async t => {
  const responses = [
    () => { throw Error('timeout') },
    () => Response.redirect('https://example.com'),
    () => Response.json({ ...snapshot, data: 'x'.repeat(5000) }),
    () => Response.json({ ...snapshot, checkedAt: '2020-01-01' }),
    () => Response.json({ ...snapshot, sessions: { active: -1 } }),
    () => Response.json({ ...snapshot, status: 'invalid' })
  ]
  for (const get of responses) {
    const mock = t.mock.method(globalThis, 'fetch', get)
    const response = await api()
    assert.equal(response.status, 503)
    assert.equal((await response.json()).status, 'unavailable')
    mock.mock.restore()
  }
})
