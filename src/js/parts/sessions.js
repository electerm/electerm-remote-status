import { $ } from './dom.js'

export function renderSessions ({ sessions, invitations, status }) {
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
}
