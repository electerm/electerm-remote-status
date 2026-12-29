import { $ } from '../parts/dom.js'
import { renderBanner } from '../parts/banner.js'
import { renderSessions } from '../parts/sessions.js'
import { renderTraffic } from '../parts/traffic.js'
import { renderComponents } from '../parts/components.js'

function render (data) {
  renderBanner(data)
  renderSessions(data)
  renderTraffic(data)
  renderComponents(data)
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
