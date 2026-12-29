import { $ } from './dom.js'

function state (id, label, color) {
  $(id).textContent = label
  $(id).className = 'state ' + color
}

export function renderComponents ({ sessions, relayTls, traffic }) {
  state('broker', sessions ? 'Operational' : 'Unreachable', sessions ? 'good' : 'bad')
  const relay = { operational: ['Operational', 'good'], unavailable: ['Unavailable', 'bad'],
    checking: ['Checking', ''], unmonitored: ['Unmonitored', ''] }
  state('relay', ...(relay[relayTls] || ['Unknown', '']))
  if (traffic?.usedBytes != null) state('meter', 'Operational', 'good')
  else if (traffic) state('meter', 'Unavailable', 'bad')
  else state('meter', sessions ? 'Disabled' : 'Unknown', '')
}
