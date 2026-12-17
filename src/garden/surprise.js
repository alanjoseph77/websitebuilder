/*
 * What makes a walk a surprise: who it is for, the notes along the path and the last letter.
 * The whole surprise is packed into the link itself (after the #), so no server or account is needed.
 */
const STORE = 'surprise-walk-v1'
const HASH = '#walk='

export const MAX_NOTES = 6
export const LIMITS = { to: 24, from: 24, note: 180, letter: 700 }

export const PRESETS = {
  love: {
    label: 'Someone I love',
    notes: [
      'I made you a garden. Take your time, there are more of these along the path.',
      'You make ordinary days worth keeping.',
      'Thank you for being the person I want to tell everything to.',
      'If I could walk anywhere tonight, it would be here, next to you.',
      'Keep going. The last one is over the bridge, under the blossom tree.',
    ],
    letter: 'You walked all this way, so here it is.\n\nYou are my favourite person. Not for one big reason, but for a hundred small ones that I notice every day.\n\nThank you for being you.',
  },
  friend: {
    label: 'A best friend',
    notes: [
      'Yes, I made you an entire garden. You are welcome.',
      'You are the first person I want to call with good news.',
      'Thank you for every time you picked up the phone.',
      'You laugh at the wrong moments, and it is the best thing about you.',
      'Keep going. The last one is over the bridge, under the blossom tree.',
    ],
    letter: 'Some friends are there for the big days. You are there for the boring ones too, and that matters more.\n\nI do not say it enough, so I built a garden to say it.\n\nThank you for being my friend.',
  },
  family: {
    label: 'Mum, Dad or family',
    notes: [
      'This garden is for you. Walk slowly, there is no hurry tonight.',
      'So much of what is good in me started with you.',
      'Thank you for everything you did without ever mentioning it.',
      'Wherever I go, home still means you.',
      'Keep going. The last one is over the bridge, under the blossom tree.',
    ],
    letter: 'You have looked after me in more ways than I will ever be able to count.\n\nTonight I wanted to give you something quiet and beautiful, with nothing for you to do except enjoy it.\n\nThank you. I love you.',
  },
  birthday: {
    label: 'A birthday',
    notes: [
      'Happy birthday! Your present is a garden. Go and explore it.',
      'Another year of you. The world did well.',
      'I hope this year is kind to you, and a little bit ridiculous too.',
      'Make a wish when you see a shooting star. They do come by.',
      'Keep going. The last one is over the bridge, under the blossom tree.',
    ],
    letter: 'Happy birthday.\n\nI hope today feels like this garden: warm lights, soft music and everyone you love not far away.\n\nHere is to you, and to the year ahead.',
  },
}

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')

/** Keep only the fields we know, at lengths the cards can show. */
export function tidy(raw) {
  const o = raw && typeof raw === 'object' ? raw : {}
  const kind = Object.prototype.hasOwnProperty.call(PRESETS, o.kind) ? o.kind : 'love'
  const notes = (Array.isArray(o.notes) ? o.notes : PRESETS[kind].notes).slice(0, MAX_NOTES).map((n) => text(n, LIMITS.note))
  return {
    kind,
    to: text(o.to, LIMITS.to),
    from: text(o.from, LIMITS.from),
    notes: notes.length ? notes : [''],
    letter: typeof o.letter === 'string' ? text(o.letter, LIMITS.letter) : PRESETS[kind].letter,
  }
}

/** What the visitor sees: blank notes are dropped. */
export function forWalking(s) {
  return { ...s, to: s.to.trim(), from: s.from.trim(), notes: s.notes.map((n) => n.trim()).filter(Boolean), letter: s.letter.trim() }
}

export function loadDraft() {
  try { return tidy(JSON.parse(localStorage.getItem(STORE))) } catch { return tidy(null) }
}
export function saveDraft(s) {
  try { localStorage.setItem(STORE, JSON.stringify(s)) } catch { /* private mode: the draft lasts until the page closes */ }
}

/** Build the link to send. */
export function surpriseLink(s) {
  const w = forWalking(s)
  const bytes = new TextEncoder().encode(JSON.stringify([1, w.to, w.from, w.notes, w.letter]))
  let bin = ''
  bytes.forEach((b) => { bin += String.fromCharCode(b) })
  const code = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${window.location.origin}${window.location.pathname}${HASH}${code}`
}

// a link that was cut short opens an empty garden, never the starter notes as if someone had written them
const BROKEN = { broken: true, gift: { to: '', from: '', notes: [], letter: '' } }

/** Read a surprise out of the address bar. Returns null when there is none. */
export function surpriseFromAddress() {
  const hash = window.location.hash
  if (!hash.startsWith(HASH)) return null
  try {
    const bin = atob(hash.slice(HASH.length).replace(/-/g, '+').replace(/_/g, '/'))
    const [version, to, from, notes, letter] = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
    if (version !== 1 || !Array.isArray(notes)) return BROKEN
    return { gift: forWalking(tidy({ to, from, notes, letter: letter || '' })) }
  } catch {
    return BROKEN
  }
}

export function clearAddress() {
  if (window.location.hash.startsWith(HASH)) window.history.replaceState(null, '', window.location.pathname + window.location.search)
}
