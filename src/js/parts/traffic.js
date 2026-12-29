import { $ } from './dom.js'

export function renderTraffic ({ traffic, sessions }) {
  const used = traffic?.usedBytes
  const measured = used != null
  $('used').textContent = measured ? used === 0 ? '< 1 MB' : used < 1e9 ? used / 1e6 + ' MB' : +(used / 1e9).toFixed(3) + ' GB' : '—'
  $('allowance').textContent = traffic ? 'of ' + traffic.limitBytes / 1e9 + ' GB' : ''
  $('traffic').value = measured ? 100 * used / traffic.limitBytes : 0
  $('reset').textContent = traffic ? 'Shared across all users · Resets at ' + traffic.resetsAt.slice(11, 16) + ' UTC' :
    sessions ? 'No daily limit' : 'Usage unavailable'
}
