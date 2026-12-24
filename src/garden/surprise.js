/*
 * What makes a walk a surprise: who it is for, the notes along the path, the house and the last letter.
 * Words can be packed into the link itself (after the #), which needs no server. Photos cannot,
 * so a walk with photos is shared through src/cloud/share.js instead.
 */
import { ARTS } from './art'
import { pack, unpack, unpackOld } from './link'

const STORE = 'surprise-walk-v1'
const PHOTO_STORE = 'surprise-walk-photos-v1'
const HASH = '#w='
const OLD_HASH = '#walk=' // the long links made before; they still open
const MAKE_HASH = '#make-walk' // opens the maker straight away: studio.otaga.in/#make-walk

export const MAX_NOTES = 6
export const MAX = { gifts: 3, frames: 8, wishes: 5, screen: 10 }
/* photos for the screen are kept after the house's: photos[SCREEN_AT + i] belongs to screen picture i */
export const SCREEN_AT = 10
/* what the screen says at the end, and the same in Japanese on the banner */
export const SCREEN_WORDS = { love: ['I love you', '愛してる'], friend: ['Thank you, friend', 'ありがとう'], family: ['We love you', '大好き'], birthday: ['Happy Birthday', 'お誕生日おめでとう'], christmas: ['Merry Christmas', 'メリークリスマス'] }
export const LIMITS = { to: 24, from: 24, note: 180, letter: 700, banner: 18, words: 20, gift: 180, caption: 60, wish: 100 }

export const ROOM_STYLES = { birthday: 'Birthday', love: 'Love', friend: 'Friends', family: 'Family' }
export const CENTRES = { cake: 'Cake with candles', flowers: 'Vase of flowers', candles: 'Candles', none: 'Nothing' }
export const TUNES = ['No music', 'Music box', 'Slow waltz', 'Lullaby']
/* the garden's season: spring blossoms, or December with falling snow and Christmas lights */
export const SEASONS = { '': 'Spring blossoms', snow: 'December snow' }

const pictures = (...captions) => captions.map((caption, i) => ({ art: i, caption }))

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
    house: {
      on: true, style: 'love', banner: '', centre: 'flowers', tune: 2,
      gifts: ['You have my whole heart. No returns.', 'One slow dance, whenever you want it.', 'A quiet weekend away, just us two.'],
      frames: pictures('Us', 'My favourite view', 'That one evening', 'Many more to come'),
      wishes: ['More slow mornings', 'A trip with no plan', 'Dancing in the kitchen', 'Growing old, laughing'],
    },
    show: { on: true, words: 'I love you' },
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
    house: {
      on: true, style: 'friend', banner: '', centre: 'candles', tune: 1,
      gifts: ['One free favour. No questions asked.', 'The last slice. Always yours.', 'My honest opinion, only when you ask for it.'],
      frames: pictures('Partners in crime', 'That trip', 'Still laughing about this', 'The next adventure'),
      wishes: ['More bad jokes', 'A road trip soon', 'Good coffee, long talks'],
    },
    show: { on: true, words: 'Best friends' },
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
    house: {
      on: true, style: 'family', banner: '', centre: 'flowers', tune: 3,
      gifts: ['A day off from everything. You have earned it.', 'Breakfast in bed, made by me.', 'A long phone call, every single week.'],
      frames: pictures('Home', 'Where it all began', 'A good day', 'All of us'),
      wishes: ['Good health', 'Slow Sundays', 'More meals together'],
    },
    show: { on: true, words: 'Thank you' },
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
    house: {
      on: true, style: 'birthday', banner: '', centre: 'cake', tune: 1,
      gifts: ['A hug, to be collected in person.', 'One whole day of doing whatever you like.', 'The biggest slice of cake. You do not have to share.'],
      frames: pictures('Little you', 'Best day ever', 'Cake time', 'To the year ahead'),
      wishes: ['A year of good news', 'New places', 'Lots of cake', 'Dreams that come true'],
    },
    show: { on: true, words: 'Happy Birthday' },
    letter: 'Happy birthday.\n\nI hope today feels like this garden: warm lights, soft music and everyone you love not far away.\n\nHere is to you, and to the year ahead.',
  },
  christmas: {
    label: 'Christmas',
    season: 'snow',
    notes: [
      'Merry Christmas! I made you a snowy garden. Follow the lanterns.',
      'You make the cold months feel warm.',
      'Of all the gifts this year, you are the one I am most thankful for.',
      'Catch a snowflake and make a wish. I already made mine.',
      'Keep going. The last one is over the bridge, under the blossom tree.',
    ],
    house: {
      on: true, style: 'family', banner: '', centre: 'candles', tune: 1,
      gifts: ['A warm hug, to be collected in person.', 'Hot chocolate, made exactly how you like it.', 'One whole cosy day together, no plans.'],
      frames: pictures('Christmas morning', 'Us', 'The best day', 'Next Christmas'),
      wishes: ['A peaceful new year', 'Snowy walks', 'More time together'],
    },
    show: { on: true, words: 'Merry Christmas' },
    letter: 'Merry Christmas.\n\nI wanted to give you something you could walk into: snow, warm lights, and a few words I mean every day.\n\nThank you for this year. Here is to the next one.',
  },
}

const NO_SHOW = { on: false, words: '' }
const NO_HOUSE = { on: false, gifts: [], frames: [], wishes: [] }
const NO_SCREEN = { on: false, title: '', pics: [] }

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')

const list = (v, fallback, max, limit) => (Array.isArray(v) ? v : fallback).slice(0, max).map((t) => text(t, limit))
const tidyShow = (raw, kind) => {
  const o = raw && typeof raw === 'object' ? raw : PRESETS[kind].show
  return { on: o.on !== false, words: text(o.words, LIMITS.words) }
}
const oneOf = (v, options, fallback) => (Object.prototype.hasOwnProperty.call(options, v) ? v : fallback)

function tidyHouse(raw, kind) {
  const d = PRESETS[kind].house
  const o = raw && typeof raw === 'object' ? raw : d
  return {
    on: o.on !== false,
    style: oneOf(o.style, ROOM_STYLES, d.style),
    banner: text(o.banner, LIMITS.banner),
    centre: oneOf(o.centre, CENTRES, d.centre),
    tune: TUNES[o.tune] ? Number(o.tune) : 0,
    gifts: list(o.gifts, d.gifts, MAX.gifts, LIMITS.gift),
    frames: (Array.isArray(o.frames) ? o.frames : d.frames).slice(0, MAX.frames).map((f) => ({ art: ARTS[f?.art] ? Number(f.art) : 0, caption: text(f?.caption, LIMITS.caption) })),
    wishes: list(o.wishes, d.wishes, MAX.wishes, LIMITS.wish),
  }
}

function tidyScreen(raw, kind) {
  const o = raw && typeof raw === 'object' ? raw : { on: true, title: SCREEN_WORDS[kind][0], pics: pictures('', '', '') }
  const pics = (Array.isArray(o.pics) ? o.pics : []).slice(0, MAX.screen).map((f) => ({ art: ARTS[f?.art] ? Number(f.art) : 0, caption: text(f?.caption, LIMITS.caption) }))
  return { on: o.on !== false, title: text(o.title, LIMITS.words), pics, sub: text(o.sub, 12), birthday: !!o.birthday }
}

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
    house: tidyHouse(o.house, kind),
    show: tidyShow(o.show, kind),
    screen: tidyScreen(o.screen, kind),
    letter: typeof o.letter === 'string' ? text(o.letter, LIMITS.letter) : PRESETS[kind].letter,
    season: oneOf(typeof o.season === 'string' ? o.season : PRESETS[kind].season || '', SEASONS, ''),
  }
}

const filled = (items) => items.map((n) => n.trim()).filter(Boolean)

/** What the visitor sees: blank notes, gifts and wishes are dropped. */
export function forWalking(s) {
  return {
    ...s, to: s.to.trim(), from: s.from.trim(), notes: filled(s.notes), letter: s.letter.trim(),
    show: { ...s.show, words: s.show.words.trim() },
    screen: { ...s.screen, title: s.screen.title.trim() || SCREEN_WORDS[s.kind][0], sub: s.screen.sub || SCREEN_WORDS[s.kind][1], birthday: s.screen.sub ? s.screen.birthday : s.kind === 'birthday' },
    house: { ...s.house, banner: s.house.banner.trim() || (s.to.trim() ? `For ${s.to.trim()}` : ''), gifts: filled(s.house.gifts), wishes: filled(s.house.wishes) },
  }
}
/** Read back a walk that was shared, trusting nothing about its shape. */
export const fromShare = (raw) => forWalking(tidy({ ...raw, letter: raw?.letter || '', house: raw?.house || NO_HOUSE, show: raw?.show || NO_SHOW, screen: raw?.screen || NO_SCREEN }))

export function loadDraft() {
  try { return tidy(JSON.parse(localStorage.getItem(STORE))) } catch { return tidy(null) }
}
export function saveDraft(s) {
  try { localStorage.setItem(STORE, JSON.stringify(s)) } catch { /* private mode: the draft lasts until the page closes */ }
}

/* photos wait on this device until the walk is shared: one data URL (or null) for each picture */
export function loadPhotos() {
  try { const p = JSON.parse(localStorage.getItem(PHOTO_STORE)); return Array.isArray(p) ? p.map((x) => (typeof x === 'string' && x.startsWith('data:image/') ? x : null)) : [] } catch { return [] }
}
/** Returns false when there was no room to remember them. */
export function savePhotos(p) {
  try { localStorage.setItem(PHOTO_STORE, JSON.stringify(p)); return true } catch { return false }
}

/** Build a link that carries the words by itself, with no photos. */
export function surpriseLink(s) {
  const w = forWalking(s)
  // a banner left blank is filled in from the name again on the other side
  const house = { ...w.house, banner: s.house.banner.trim() }
  return `${window.location.origin}${window.location.pathname}${HASH}${pack([4, w.to, w.from, w.notes, w.letter, house, w.show, w.screen, w.season])}`
}

// a link that was cut short opens an empty garden, never the starter notes as if someone had written them
const BROKEN = { broken: true, gift: { to: '', from: '', notes: [], letter: '', house: NO_HOUSE, show: NO_SHOW, screen: NO_SCREEN } }

/** Read a surprise out of the address bar. Returns null when there is none. */
export function surpriseFromAddress() {
  const hash = window.location.hash
  // a direct link to the maker, while its buttons on the landing page are hidden
  if (hash === MAKE_HASH) return { edit: true }
  try {
    if (hash.startsWith(HASH)) return read(unpack(hash.slice(HASH.length)), [4])
    if (hash.startsWith(OLD_HASH)) return read(unpackOld(hash.slice(OLD_HASH.length)), [1, 2, 3])
    return null
  } catch {
    return BROKEN
  }
}
function read([version, to, from, notes, letter, house, show, screen, season], versions) {
  if (!versions.includes(version) || !Array.isArray(notes)) return BROKEN
  return { gift: fromShare({ to, from, notes, letter, house, show, screen, season: season || '' }) }
}

export function clearAddress() {
  if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search)
}
