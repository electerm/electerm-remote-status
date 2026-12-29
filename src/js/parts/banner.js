import { states } from '../../data/en.json'
import { $ } from './dom.js'

const icons = { good: 'm8 16 5.5 5.5L24 10', warn: 'M16 8v10m0 5v.2', bad: 'm10 10 12 12M22 10 10 22', neutral: 'M9 16h14' }

export function renderBanner ({ status, checkedAt }) {
  const { tone, title, summary } = states[status] || states.unavailable
  document.querySelector('main').dataset.tone = tone
  $('title').textContent = title
  $('summary').textContent = summary
  $('mark').setAttribute('d', icons[tone])
  $('time').textContent = (status === 'unavailable' ? 'Last attempt ' : 'Checked ') +
    new Date(checkedAt).toISOString().slice(11, 19) + ' UTC'
}
