const $ = id => document.getElementById(id)
const states = {
  operational: ['good', 'All systems operational', 'Ready for new remote sessions.'],
  checking: ['neutral', 'Checking the relay', 'The signaling server is accepting new sessions.'],
  sessions_full: ['warn', 'All sessions in use', 'Try again after a session ends or host your own server.'],
  invitations_full: ['warn', 'Invitation queue full', 'Existing invitations still work. Try creating a new one later.'],
  degraded: ['warn', 'Relay TLS unavailable', 'Direct connections may still work.'],
  quota_exhausted: ['warn', 'Daily traffic limit reached', 'Try again after 00:00 UTC or host your own server.'],
  meter_unavailable: ['bad', 'Traffic meter unavailable', 'New sessions are paused until metering recovers.'],
  unavailable: ['bad', 'Service status unavailable', 'No fresh response from the server. Retrying automatically.']
}
const icons = { good: 'm8 16 5.5 5.5L24 10', warn: 'M16 8v10m0 5v.2', bad: 'm10 10 12 12M22 10 10 22', neutral: 'M9 16h14' }

function state (id, label, color) {
  $(id).textContent = label
  $(id).className = 'state ' + color
}

function render (data) {
  const { status, sessions, traffic, invitations, relayTls, checkedAt } = data
  const [tone, title, summary] = states[status] || states.unavailable
  document.querySelector('main').dataset.tone = tone
  $('title').textContent = title
  $('summary').textContent = summary
  $('mark').setAttribute('d', icons[tone])
  $('time').textContent = (status === 'unavailable' ? 'Last attempt ' : 'Checked ') +
    new Date(checkedAt).toISOString().slice(11, 19) + ' UTC'

  const free = sessions && sessions.capacity - sessions.active
  const paused = ['meter_unavailable', 'quota_exhausted'].includes(status)
  $('available').textContent = sessions ? paused ? 0 : free : '—'
  $('capacity').textContent = sessions ? 'of ' + sessions.capacity : ''
  $('slots').replaceChildren()
  if (sessions) {
    const segments = Math.min(50, sessions.capacity)
    for (let i = 0; i < segments; i++) {
      const block = document.createElement('i')
      if (!paused && i < Math.round(free * segments / sessions.capacity)) block.className = 'free'
      $('slots').append(block)
    }
  }
  $('invites').textContent = invitations
    ? sessions.active + ' in use · ' + invitations.waiting + ' of ' + invitations.capacity + ' invitations waiting'
    : 'Session counts unavailable'
  $('duration').textContent = sessions ? 'Session limit · ' + (sessions.maxSeconds % 60
    ? sessions.maxSeconds + ' seconds' : sessions.maxSeconds / 60 + ' min') : 'Official service'

  const used = traffic?.usedBytes
  const measured = used != null
  $('used').textContent = measured ? used === 0 ? '< 1 MB' : used < 1e9 ? used / 1e6 + ' MB' : +(used / 1e9).toFixed(3) + ' GB' : '—'
  $('allowance').textContent = traffic ? 'of ' + traffic.limitBytes / 1e9 + ' GB' : ''
  $('traffic').value = measured ? 100 * used / traffic.limitBytes : 0
  $('reset').textContent = traffic ? 'Shared across all users · Resets at ' + traffic.resetsAt.slice(11, 16) + ' UTC' :
    sessions ? 'No daily limit' : 'Usage unavailable'

  state('broker', sessions ? 'Operational' : 'Unreachable', sessions ? 'good' : 'bad')
  const relay = { operational: ['Operational', 'good'], unavailable: ['Unavailable', 'bad'],
    checking: ['Checking', ''], unmonitored: ['Unmonitored', ''] }
  state('relay', ...(relay[relayTls] || ['Unknown', '']))
  if (measured) state('meter', 'Operational', 'good')
  else if (traffic) state('meter', 'Unavailable', 'bad')
  else state('meter', sessions ? 'Disabled' : 'Unknown', '')
}

let pending = false
async function refresh () {
  if (pending) return
  pending = true
  $('refresh').disabled = true
  try {
    const response = await fetch('/api/status', { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw Error('No current status')
    render(await response.json())
  } catch {
    render({ status: 'unavailable', checkedAt: new Date().toISOString() })
  } finally {
    $('refresh').disabled = false
    pending = false
  }
}
$('refresh').addEventListener('click', refresh)
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() })
setInterval(() => { if (!document.hidden) refresh() }, 30000)
refresh()
