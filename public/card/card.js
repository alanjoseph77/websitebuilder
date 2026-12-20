/*
 * Otaga pop-up cards (otaga.in/card)
 *
 * This file connects the 3D card (app.js) to the Firebase Realtime Database and adds the pages around it:
 * the "make a card" screen, sharing, the "who signed" list, live toasts and the Instagram picture.
 *
 * Privacy: each card's words and notes are locked (AES-GCM) in the browser before upload. The key is only in
 * the link after the #, which browsers never send to a server. Anyone with the link can read and sign.
 *
 * Who may write what is enforced by database.rules.json (cards/...), using Firebase anonymous sign-in:
 * visitors never see a login, but each device gets an id, so only you can change your own note and only the
 * person who made the card can hide notes or delete it. See CARDS-SETUP.md.
 *
 * cardMakers/{uid} holds when that device last made a card, so the rules can allow one new card every 30 seconds.
 *
 * Database layout, cards/{id}:
 *   o        the maker's id (anonymous sign-in uid)
 *   c        the card settings, sealed: { design, to, from, msg, openOn, made }
 *   e        when signing closes (ms since 1970); after that the card is read-only, and a year later it can't be opened
 *   n/{uid}  one person's note, sealed: { name, items, at }
 *   h/{uid}  true when the maker has hidden that person's note
 */
(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const params = new URLSearchParams(location.search)
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  const CFG = window.OTAGA_CARD || {}
  const emu = local && (params.get('emu') || CFG.emulator) // test server, only on this computer
  const DB = (emu ? `${emu}/db` : CFG.databaseURL || '').replace(/\/$/, '')
  const AUTH = emu ? `${emu}/identitytoolkit/v1` : 'https://identitytoolkit.googleapis.com/v1'
  const TOKEN = emu ? `${emu}/securetoken/v1` : 'https://securetoken.googleapis.com/v1'
  const KEY = emu ? 'test' : CFG.apiKey || ''
  const SITE = 'otaga.in'
  const MAKE_URL = location.protocol === 'https:' ? `${location.origin}/card/` : 'https://studio.otaga.in/card/'
  const SHORT = MAKE_URL.replace(/^https?:\/\//, '').replace(/\/$/, '')
  const HANDLE = '@otaga.in'
  const ready = () => Boolean(DB && KEY && window.crypto && window.crypto.subtle)
  const KEEP = 365 * 864e5 // a card stays readable this long after signing closes (matches database.rules.json)

  const DESIGNS = [
    { id: 'christmas', label: 'A Christmas Spectacular', blurb: 'A festive toy theatre', group: 'Christmas' },
    { id: 'workshop', label: 'Santa\u2019s Workshop', blurb: 'A cosy fireside scene', group: 'Christmas' },
    { id: 'village', label: 'Silent Night Village', blurb: 'A sleigh over snowy rooftops', group: 'Christmas' },
    { id: 'lantern', label: 'Star Lantern Street', blurb: 'A festive Indian Christmas', group: 'Christmas' },
  ]
  const isXmas = (d) => DESIGNS.find((x) => x.id === d)?.group === 'Christmas'

  /* ------------------------------------------------------------------ small helpers */
  const enc = new TextEncoder()
  const dec = new TextDecoder()
  const toB64 = (bytes) => {
    let s = ''
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
    return btoa(s)
  }
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
  const toUrl = (b) => toB64(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const fromUrl = (s) => fromB64(s.replace(/-/g, '+').replace(/_/g, '/'))
  const random = (n) => crypto.getRandomValues(new Uint8Array(n))
  const openKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
  async function seal(key, obj) {
    const iv = random(12)
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj))))
    const out = new Uint8Array(12 + body.length)
    out.set(iv)
    out.set(body, 12)
    return toB64(out)
  }
  async function unseal(key, text) {
    const b = fromB64(text)
    return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))))
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const store = {
    get(k, d) {
      try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d } catch { return d }
    },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* private mode */ }
    },
  }
  function problem(code, detail) {
    const e = new Error(detail || code)
    e.code = code
    return e
  }
  let toastTimer = 0
  function toast(text, ms = 3600) {
    const t = $('toast')
    if (!t) return
    t.textContent = text
    t.hidden = false
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => { t.hidden = true }, ms)
  }
  const fmtDate = (ms) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', ...(new Date(ms).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) })

  /* ------------------------------------------------------------------ sign-in (anonymous) */
  const AUTH_KEY = 'otagacard.auth.v1'
  let auth = store.get(AUTH_KEY, null)
  async function postJson(url, body, form) {
    let res
    try {
      res = await fetch(url, form
        ? { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }
        : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    } catch { throw problem('offline') }
    const j = await res.json().catch(() => ({}))
    if (!res.ok) throw problem(res.status >= 500 ? 'offline' : 'auth', j?.error?.message || String(res.status))
    return j
  }
  async function signIn() {
    if (!ready()) throw problem('setup')
    if (auth && auth.token && auth.exp - Date.now() > 120000) return auth
    if (auth && auth.refresh) {
      try {
        const j = await postJson(`${TOKEN}/token?key=${KEY}`, `grant_type=refresh_token&refresh_token=${encodeURIComponent(auth.refresh)}`, true)
        auth = { uid: j.user_id, token: j.id_token, refresh: j.refresh_token, exp: Date.now() + Number(j.expires_in) * 1000 }
        store.set(AUTH_KEY, auth)
        return auth
      } catch (e) {
        if (e.code === 'offline') throw e
      }
    }
    const j = await postJson(`${AUTH}/accounts:signUp?key=${KEY}`, { returnSecureToken: true })
    auth = { uid: j.localId, token: j.idToken, refresh: j.refreshToken, exp: Date.now() + Number(j.expiresIn) * 1000 }
    store.set(AUTH_KEY, auth)
    return auth
  }
  const myUid = () => (S.preview ? 'you' : (auth && auth.uid) || null)

  /* ------------------------------------------------------------------ database (REST) */
  async function rest(method, path, body, withAuth = true) {
    let url = `${DB}/${path}.json`
    if (withAuth) url += `?auth=${encodeURIComponent((await signIn()).token)}`
    let res
    try {
      res = await fetch(url, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
    } catch { throw problem('offline') }
    if (res.status === 401 || res.status === 403) throw problem('permission_denied')
    if (!res.ok) throw problem(res.status >= 500 ? 'offline' : 'error', String(res.status))
    return res.json()
  }

  /* ------------------------------------------------------------------ my cards (this device) */
  const MINE = 'otagacard.mine.v1'
  const myCards = () => store.get(MINE, []).filter((c) => c && c.e + KEEP > Date.now())
  function rememberCard(entry) {
    store.set(MINE, [entry, ...myCards().filter((c) => c.id !== entry.id)].slice(0, 40))
  }
  const forgetCard = (id) => store.set(MINE, myCards().filter((c) => c.id !== id))

  /* ------------------------------------------------------------------ links */
  const linkFor = (id, key, recipient) => `${location.origin}/card/#c=${id}.${key}${recipient ? '.r' : ''}`
  function fromAddress() {
    const m = /^#c=([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{43})(\.r)?$/.exec(location.hash)
    return m ? { id: m[1], key: m[2], recipient: !!m[3] } : null
  }
  function closesAt(now = new Date()) {
    // Signing on Christmas cards closes on 31 January; anything else stays open for 45 days.
    const m = now.getMonth()
    if (m >= 10 || m === 0) {
      const y = m === 0 ? now.getFullYear() : now.getFullYear() + 1
      const jan31 = new Date(y, 0, 31, 23, 59, 59).getTime()
      if (jan31 - now.getTime() > 10 * 864e5) return jan31
    }
    return now.getTime() + 45 * 864e5
  }

  /* ================================================================== the open card */
  const S = {
    id: null, keyText: null, key: null, cfg: null, raw: null, owner: false, closed: false, recipient: false,
    notes: new Map(), // uid -> { name, items, at }
    hidden: new Set(),
    shown: new Set(), // uids currently given to the card as visible
    listeners: [],
    loadedOnce: false,
    preview: false, // a sample card to try: nothing leaves this device
  }
  const visible = (uid) => S.notes.has(uid) && (S.notes.get(uid).items || []).length > 0 && !S.hidden.has(uid)
  const myName = () => store.get('otagacard.name', '') || (S.notes.get(myUid())?.name || '')

  async function applyRaw(raw, { quiet } = {}) {
    raw = raw || {}
    S.raw = raw
    const n = raw.n || {}
    S.hidden = new Set(Object.keys(raw.h || {}).filter((k) => raw.h[k]))
    const seen = new Set()
    for (const [uid, text] of Object.entries(n)) {
      seen.add(uid)
      const prev = S.notes.get(uid)
      if (prev && prev._t === text) continue
      try {
        const v = await unseal(S.key, text)
        S.notes.set(uid, { name: String(v.name || '').slice(0, 40), items: Array.isArray(v.items) ? v.items : [], at: v.at || 0, _t: text })
      } catch { /* not readable with this key */ }
    }
    for (const uid of [...S.notes.keys()]) if (!seen.has(uid)) S.notes.delete(uid)
    emitChanges(quiet)
  }
  function emitChanges(quiet) {
    const changes = []
    const newcomers = []
    for (const uid of S.notes.keys()) {
      if (visible(uid)) {
        changes.push({ type: S.shown.has(uid) ? 'modified' : 'added', doc: docFor(uid) })
        if (!S.shown.has(uid) && S.loadedOnce && uid !== myUid()) newcomers.push(uid)
        S.shown.add(uid)
      }
    }
    for (const uid of [...S.shown]) {
      if (!visible(uid)) {
        changes.push({ type: 'removed', doc: docFor(uid) })
        S.shown.delete(uid)
      }
    }
    if (changes.length) {
      const snap = { docChanges: () => changes, metadata: { fromCache: false } }
      S.listeners.forEach((cb) => { try { cb(snap) } catch (e) { console.warn(e) } })
    }
    if (!quiet && newcomers.length) {
      const names = newcomers.map((u) => S.notes.get(u)?.name || 'Someone')
      toast(names.length === 1 ? `${names[0]} just signed the card \u2728` : `${names.length} people just signed the card \u2728`)
    }
    const meHidden = !!myUid() && S.hidden.has(myUid())
    if (S.loadedOnce && meHidden && !S.meHidden) toast('The person who made this card hid your note, so others can\u2019t see it.', 6000)
    S.meHidden = meHidden
    S.loadedOnce = true
    refreshSigners()
  }
  const docFor = (uid) => ({ id: uid, data: () => ({ v: 1, items: S.notes.get(uid)?.items || [], at: S.notes.get(uid)?.at || 0 }) })

  // live updates: the database streams changes (server-sent events); polling is the fallback
  let stream = null
  let pollTimer = 0
  function startLive() {
    const url = `${DB}/cards/${S.id}.json`
    const fallback = () => {
      clearInterval(pollTimer)
      pollTimer = setInterval(async () => {
        try { await applyRaw(await rest('GET', `cards/${S.id}`, undefined, false)) } catch { /* try again */ }
      }, 7000)
    }
    if (!window.EventSource) return fallback()
    let fails = 0
    const open = () => {
      stream = new EventSource(url)
      const onEvent = async (ev) => {
        fails = 0
        let msg
        try { msg = JSON.parse(ev.data) } catch { return }
        if (!msg) return
        const raw = structuredClone(S.raw || {})
        const parts = msg.path.split('/').filter(Boolean)
        const setAt = (obj, ps, val, merge) => {
          if (!ps.length) return merge && val && typeof val === 'object' ? { ...obj, ...val } : val
          const [h, ...rest] = ps
          const child = obj && typeof obj === 'object' ? obj[h] : undefined
          const next = setAt(child || {}, rest, val, merge)
          const o = { ...(obj && typeof obj === 'object' ? obj : {}) }
          if (next === null || next === undefined) delete o[h]
          else o[h] = next
          return o
        }
        const merged = setAt(raw, parts, msg.data, ev.type === 'patch')
        if (merged === null) return gone()
        await applyRaw(merged)
      }
      stream.addEventListener('put', onEvent)
      stream.addEventListener('patch', onEvent)
      stream.addEventListener('cancel', () => gone())
      stream.onerror = () => {
        if (++fails > 3) {
          stream.close()
          fallback()
        }
      }
    }
    open()
  }
  function gone() {
    try { stream && stream.close() } catch { /* fine */ }
    clearInterval(pollTimer)
    showMessage('This card is no longer here', 'It was deleted, or it closed more than a year ago. You can make a new one in a minute.', true)
  }

  /* the storage the 3D card expects (same shape as Claude's artifact storage) */
  function installAdapter() {
    const db = {
      collection() {
        return {
          onSnapshot(cb) {
            S.listeners.push(cb)
            setTimeout(() => {
              const changes = [...S.shown].map((uid) => ({ type: 'added', doc: docFor(uid) }))
              cb({ docChanges: () => changes, metadata: { fromCache: false } })
            }, 0)
            return () => { S.listeners = S.listeners.filter((x) => x !== cb) }
          },
        }
      },
      doc(path) {
        if (path === 'card/config') {
          return {
            get: async () => ({ exists: true, data: () => ({ design: S.cfg.design }) }),
            set: async (v) => {
              if (!S.owner) throw problem('permission_denied')
              const cfg = { ...S.cfg, design: v.design }
              await rest('PUT', `cards/${S.id}/c`, await seal(S.key, cfg))
              S.cfg = cfg
            },
          }
        }
        const uid = path.split('/')[1]
        const mine = () => uid === myUid()
        return {
          get: async () => ({ exists: S.notes.has(uid), data: () => docFor(uid).data() }),
          set: async (v) => {
            if (mine()) {
              const items = Array.isArray(v.items) ? v.items : []
              const note = { name: myName() || 'A friend', items, at: Date.now() }
              await rest('PUT', `cards/${S.id}/n/${uid}`, await seal(S.key, note))
              return
            }
            if (S.owner) return setHidden(uid, true) // the maker removing someone's note hides it instead
            throw problem('permission_denied')
          },
          delete: async () => {
            if (mine()) return rest('DELETE', `cards/${S.id}/n/${uid}`)
            if (S.owner) return setHidden(uid, true)
            throw problem('permission_denied')
          },
        }
      },
    }
    const user = {
      id: async () => myUid(),
      can: async () => !S.closed && !!myUid(),
      isOwner: async () => S.owner,
      canEdit: async () => S.owner && !S.closed,
      profiles: async (ids) => Object.fromEntries(ids.map((i) => [i, { name: S.notes.get(i)?.name || '' }])),
    }
    window.claude = { use: async (name) => (name === 'db' ? db : name === 'user' ? user : null) }
  }

  async function setHidden(uid, hide) {
    if (!S.owner) throw problem('permission_denied')
    if (hide) await rest('PUT', `cards/${S.id}/h/${uid}`, true)
    else await rest('DELETE', `cards/${S.id}/h/${uid}`)
    const raw = structuredClone(S.raw || {})
    raw.h = { ...(raw.h || {}) }
    if (hide) raw.h[uid] = true
    else delete raw.h[uid]
    await applyRaw(raw, { quiet: true })
  }

  /* ------------------------------------------------------------------ sample card (what QR codes and shared posts open) */
  const SAMPLE = [
    ['s1', 'Meera', { x: 520, y: 150, s: 1.3, r: -0.05, f: 0, c: 2, t: 'Merry Christmas Priya!\nYou made this year so fun' }],
    ['s2', 'Arjun', { x: 1480, y: 165, s: 1.3, r: 0.05, f: 1, c: 0, t: 'Thank you for\neverything! - Arjun' }],
    ['s3', 'Ananya', { x: 450, y: 300, s: 1.4, r: 0.06, f: 3, c: 6, t: 'Ho ho ho!\nLove, Ananya' }],
    ['s4', 'Rohan', { x: 1460, y: 290, s: 1.3, r: -0.04, f: 4, c: 3, t: 'Best team lead ever' }],
  ]
  const LATE = ['s5', 'Sam', { x: 560, y: 440, s: 1.2, r: -0.03, f: 2, c: 4, t: 'Have a magical holiday! - Sam' }]
  const PV_KEY = 'otagacard.sample.v1'
  function sampleNote(uid, name, n, k, at) {
    S.notes.set(uid, { name, items: [{ i: 'n' + uid, k: 't', z: k + 1, g: 0, w: 0, ...n }], at })
  }
  function startPreview(design) {
    S.preview = true
    S.cfg = { design, to: 'Priya', from: 'The design team', msg: '' }
    const t0 = Date.now() - 2 * 36e5
    SAMPLE.forEach(([uid, name, n], k) => sampleNote(uid, name, n, k, t0 + k * 9e5))
    const mine = store.get(PV_KEY, null)
    if (mine && Array.isArray(mine.items) && mine.items.length) S.notes.set('you', { name: myName() || 'You', items: mine.items, at: mine.at || Date.now() })
    const push = (changes) => {
      const snap = { docChanges: () => changes, metadata: { fromCache: false } }
      S.listeners.forEach((cb) => { try { cb(snap) } catch (e) { console.warn(e) } })
      refreshSigners()
    }
    const db = {
      collection() {
        return {
          onSnapshot(cb) {
            S.listeners.push(cb)
            setTimeout(() => {
              const changes = []
              for (const uid of S.notes.keys()) if (visible(uid)) { S.shown.add(uid); changes.push({ type: 'added', doc: docFor(uid) }) }
              S.loadedOnce = true
              cb({ docChanges: () => changes, metadata: { fromCache: false } })
            }, 0)
            return () => { S.listeners = S.listeners.filter((x) => x !== cb) }
          },
        }
      },
      doc(path) {
        if (path === 'card/config') return { get: async () => ({ exists: true, data: () => ({ design }) }), set: async () => { throw problem('permission_denied') } }
        const uid = path.split('/')[1]
        return {
          get: async () => ({ exists: S.notes.has(uid), data: () => docFor(uid).data() }),
          set: async (v) => {
            if (uid !== 'you') throw problem('permission_denied')
            const items = Array.isArray(v.items) ? v.items : []
            const at = Date.now()
            store.set(PV_KEY, { items, at })
            const had = S.shown.has('you')
            S.notes.set('you', { name: myName() || 'You', items, at })
            if (items.length) { S.shown.add('you'); push([{ type: had ? 'modified' : 'added', doc: docFor('you') }]) }
          },
          delete: async () => {
            if (uid !== 'you') throw problem('permission_denied')
            try { localStorage.removeItem(PV_KEY) } catch { /* private mode */ }
            S.notes.delete('you')
            if (S.shown.delete('you')) push([{ type: 'removed', doc: docFor('you') }])
          },
        }
      },
    }
    // a friend "signs" while you watch, to show the live part
    S.addLate = () => {
      if (S.notes.has(LATE[0])) return
      sampleNote(LATE[0], LATE[1], LATE[2], SAMPLE.length, Date.now())
      S.shown.add(LATE[0])
      push([{ type: 'added', doc: docFor(LATE[0]) }])
      toast(`${LATE[1]} just signed the card \u2728`)
    }
    window.claude = {
      use: async (name) => (name === 'db' ? db : name === 'user' ? {
        id: async () => 'you',
        can: async () => true,
        isOwner: async () => false,
        canEdit: async () => false,
        profiles: async (ids) => Object.fromEntries(ids.map((i) => [i, { name: S.notes.get(i)?.name || (i === 'you' ? myName() : '') }])),
      } : null),
    }
    warmUp(design)
    loadEngine()
  }

  async function openCard(a) {
    S.id = a.id
    S.keyText = a.key
    S.recipient = a.recipient
    warmUp(null)
    try { S.key = await openKey(fromUrl(a.key)) } catch { return showMessage('This link is not complete', 'Ask the person who sent it to copy it again.', true) }
    let raw
    try {
      raw = await rest('GET', `cards/${S.id}`, undefined, false)
    } catch (e) {
      if (e.code === 'permission_denied') raw = null
      else return showMessage('Could not load the card', 'Check your connection and reload the page.', false)
    }
    if (!raw || !raw.c) return showMessage('This card is no longer here', 'It was deleted, or it closed more than a year ago. You can make a new one in a minute.', true)
    try { S.cfg = await unseal(S.key, raw.c) } catch { return showMessage('This link is not complete', 'Ask the person who sent it to copy it again.', true) }
    warmUp(S.cfg.design)
    S.closed = !(raw.e > Date.now())
    // sign in quietly so this device can sign; if that fails the card still opens to read
    try { await signIn() } catch (e) { console.warn('sign-in failed', e) }
    S.owner = !!myUid() && raw.o === myUid()
    if (S.owner) rememberCard({ id: S.id, key: S.keyText, to: S.cfg.to, design: S.cfg.design, e: raw.e, made: S.cfg.made })
    if (S.recipient && S.cfg.openOn && Date.now() < S.cfg.openOn && !S.owner) return showLocked()
    await applyRaw(raw, { quiet: true })
    S.e = raw.e
    installAdapter()
    document.title = S.cfg.to ? `A card for ${S.cfg.to}` : 'A card for you'
    const h1 = document.querySelector('#loading h1')
    if (h1 && S.cfg.to) h1.textContent = `A card for ${S.cfg.to}`
    loadEngine()
    startLive()
  }

  const ENGINE = 'app.js?v=' + (window.OTAGA_CARD_VERSION || '3')
  const phone = matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 820
  const PICS = {
    christmas: ['workshop_hero.webp', 'theatre_snowman.webp', 'theatre_gifts.webp'],
    workshop: ['workshop_sky.jpg', 'workshop_cover.jpg', 'workshop_far.webp', 'workshop_mid.webp', 'workshop_front.webp', 'workshop_hero.webp'],
    village: ['village_sky.jpg', 'village_cover.jpg', 'village_far.webp', 'village_mid.webp', 'village_front.webp', 'village_hero.webp'],
    lantern: ['lantern_sky.jpg', 'lantern_cover.jpg', 'lantern_far.webp', 'lantern_mid.webp', 'lantern_front.webp'],
  }
  // start downloading the 3D card and its pictures straight away, alongside everything else
  function warmUp(design) {
    if (!document.querySelector('link[data-engine]')) {
      const l = document.createElement('link')
      l.rel = 'preload'
      l.as = 'script'
      l.href = ENGINE
      l.dataset.engine = '1'
      document.head.append(l)
    }
    for (const f of PICS[design] || []) {
      const im = new Image()
      im.src = 'img/' + (phone ? f.replace(/(\.\w+)$/, '_m$1') : f)
    }
  }
  function loadEngine() {
    const s = document.createElement('script')
    s.src = ENGINE
    document.body.append(s)
    const obs = new MutationObserver(() => {
      if (document.body.classList.contains('ready')) {
        obs.disconnect()
        afterReady()
      }
    })
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  }

  /* ------------------------------------------------------------------ extra buttons and panels */
  function afterReady() {
    const top = $('top')
    const bar = document.createElement('div')
    bar.className = 'x-top'
    bar.innerHTML = `
      <button class="pill" id="x-share" aria-haspopup="dialog">${icon('share')}<span>Share</span></button>
      <button class="pill" id="x-pic" aria-haspopup="dialog">${icon('camera')}<span>Picture</span></button>`
    if (!S.id) bar.querySelector('#x-share').hidden = true
    if (S.preview) bar.querySelector('#x-pic').hidden = true
    top.insertBefore(bar, $('how'))
    $('x-share').onclick = openShare
    $('x-pic').onclick = openPicture
    const count = $('count')
    count.setAttribute('role', 'button')
    count.tabIndex = 0
    count.title = 'See who signed'
    count.onclick = openSigners
    count.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSigners() } }
    if (S.cfg && (S.cfg.to || S.cfg.from)) {
      const d = document.createElement('div')
      d.id = 'x-ded'
      d.innerHTML = `${S.cfg.to ? `<b>For ${esc(S.cfg.to)}</b>` : ''}${S.cfg.msg ? `<span>\u201c${esc(S.cfg.msg)}\u201d</span>` : ''}${S.cfg.from ? `<i>from ${esc(S.cfg.from)}</i>` : ''}`
      $('dock').insertBefore(d, $('dock').firstChild)
    }
    fillHelp()
    if (S.preview) previewChrome()
    // ask for a name the first time someone signs
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('#b-sign')
      if (!b || !S.id || S.closed || myName()) return
      e.preventDefault()
      e.stopImmediatePropagation()
      askName(() => b.click())
    }, true)
    if (S.id && S.closed) setTimeout(() => toast(`Signing closed on ${fmtDate(S.e)}. You can still open the card and read every note.`, 6000), 1200)
    if (S.id && sessionStorage.getItem('otagacard.justMade') === S.id) {
      sessionStorage.removeItem('otagacard.justMade')
      setTimeout(openShare, 900)
    }
  }

  function previewChrome() {
    document.body.classList.add('x-sample')
    const own = document.createElement('div')
    own.id = 'x-own'
    own.innerHTML = `<a class="cta" href="?make&d=${encodeURIComponent(S.cfg.design)}">Make your own <small>free</small></a>
      <span>Sample card \u00b7 try signing it</span>`
    $('top').insertBefore(own, $('top').firstChild)
    const others = document.createElement('div')
    others.id = 'x-others'
    others.innerHTML = DESIGNS.map((d) => `<a href="?design=${d.id}#demo" class="${d.id === S.cfg.design ? 'on' : ''}" title="${esc(d.label)}"><img src="img/thumb_${d.id}.jpg" alt="${esc(d.label)}"></a>`).join('')
    $('dock').insertBefore(others, $('dock').firstChild)
    // open by itself, then let a friend sign while they watch
    const open = $('b-open')
    setTimeout(() => { if (open && !open.hidden && !S.touched) open.click() }, 1100)
    setTimeout(() => S.addLate && S.addLate(), 6500)
    addEventListener('pointerdown', () => { S.touched = true }, { once: true, capture: true })
  }

  function modal(id, html, { wide } = {}) {
    let m = $(id)
    if (!m) {
      m = document.createElement('div')
      m.id = id
      m.className = 'x-modal'
      m.setAttribute('role', 'dialog')
      m.setAttribute('aria-modal', 'true')
      document.body.append(m)
      m.addEventListener('click', (e) => { if (e.target === m) m.hidden = true })
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && !m.hidden) { m.hidden = true; e.stopPropagation() } }, true)
    }
    m.innerHTML = `<section class="${wide ? 'wide' : ''}"><button class="icon close x-close" aria-label="Close">${icon('x')}</button>${html}</section>`
    m.querySelector('.x-close').onclick = () => { m.hidden = true }
    m.hidden = false
    return m
  }

  function askName(then) {
    const m = modal('x-name', `
      <h2>Who\u2019s signing?</h2>
      <p>Your name shows when someone taps your note.</p>
      <form id="x-name-f"><input id="x-name-i" maxlength="40" autocomplete="name" placeholder="Your name" value="${esc(myName())}" required>
      <button class="cta" type="submit">Continue</button></form>`)
    const i = $('x-name-i')
    setTimeout(() => i.focus(), 50)
    $('x-name-f').onsubmit = (e) => {
      e.preventDefault()
      const v = i.value.trim().slice(0, 40)
      if (!v) return
      store.set('otagacard.name', v)
      m.hidden = true
      then && then()
    }
  }

  function shareText(recipient) {
    const to = S.cfg?.to
    return recipient
      ? `${to ? `${to}, ` : ''}here\u2019s your card from all of us \ud83c\udf84`
      : `${to ? `Sign ${to}\u2019s card` : 'Sign this card'} ${isXmas(S.cfg?.design) ? '\ud83c\udf84' : '\u2728'} Add a note, then pass it on:`
  }
  function openShare() {
    const friends = linkFor(S.id, S.keyText, false)
    const forThem = S.cfg.openOn ? linkFor(S.id, S.keyText, true) : null
    const row = (label, link, recipient) => `
      <div class="x-link">
        <label>${label}</label>
        <div class="x-row"><input readonly value="${esc(link)}" onfocus="this.select()"><button class="sec x-copy" data-l="${esc(link)}">Copy</button></div>
        <div class="x-row x-go">
          ${navigator.share ? `<button class="cta x-native" data-l="${esc(link)}" data-r="${recipient ? 1 : ''}">Share\u2026</button>` : ''}
          <a class="sec" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText(recipient) + ' ' + link)}">WhatsApp</a>
        </div>
      </div>`
    const m = modal('x-sharebox', `
      <h2>Share this card</h2>
      <p>Anyone with the link can sign, and can pass it on to more people.</p>
      ${row(forThem ? 'Link for friends to sign' : 'Card link', friends, false)}
      ${forThem && S.owner ? row(`Link for ${esc(S.cfg.to || 'them')} \u00b7 opens ${fmtDate(S.cfg.openOn)}`, forThem, true) : ''}
      <p class="x-small">${S.closed ? `Signing closed on ${fmtDate(S.e)}, but the card can still be read until ${fmtDate(S.e + KEEP)}.` : `Friends can sign until ${fmtDate(S.e)}, and the card can be read until ${fmtDate(S.e + KEEP)}.`} Notes are locked, and only people with the link can read them.</p>`)
    m.querySelectorAll('.x-copy').forEach((b) => {
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(b.dataset.l); b.textContent = 'Copied' } catch { b.previousElementSibling.select() }
      }
    })
    m.querySelectorAll('.x-native').forEach((b) => {
      b.onclick = () => navigator.share({ title: document.title, text: shareText(!!b.dataset.r), url: b.dataset.l }).catch(() => {})
    })
  }

  function openSigners() {
    const ids = [...S.notes.keys()].filter((u) => (S.notes.get(u).items || []).length && (S.owner || !S.hidden.has(u)))
    ids.sort((a, b) => (S.notes.get(a).at || 0) - (S.notes.get(b).at || 0))
    const li = ids.map((u) => {
      const n = S.notes.get(u)
      const hidden = S.hidden.has(u)
      return `<li class="${hidden ? 'off' : ''}"><span>${esc(n.name || 'Someone')}${u === myUid() ? ' <i>(you)</i>' : ''}${hidden ? ' <i>hidden</i>' : ''}</span>${S.owner && u !== myUid() ? `<button class="sec x-hide" data-u="${esc(u)}">${hidden ? 'Show' : 'Hide'}</button>` : ''}</li>`
    }).join('')
    const m = modal('x-signers', `
      <h2>Signed by</h2>
      ${ids.length ? `<ol class="x-list">${li}</ol>` : '<p>No one has signed yet. Be the first!</p>'}
      ${S.owner ? '<p class="x-small">You made this card, so you can hide a note. Hidden notes stay saved, and you can show them again.</p>' : ''}`)
    m.querySelectorAll('.x-hide').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true
        try { await setHidden(b.dataset.u, !S.hidden.has(b.dataset.u)); openSigners() } catch { toast('Could not change that note. Try again.'); b.disabled = false }
      }
    })
  }
  function refreshSigners() {
    const m = $('x-signers')
    if (m && !m.hidden) openSigners()
  }

  function fillHelp() {
    const sec = document.querySelector('#panel section')
    if (!sec) return
    const ol = sec.querySelector('ol')
    if (ol) {
      ol.innerHTML = `
        <li>Open the card and tap <b>Sign the card</b>. Add your name, then draw or type anywhere. It saves by itself, and you can change it later on this device.</li>
        <li>Everyone with the link sees every note. Tap a note to see who left it, or tap the count to see everyone.</li>
        <li>Tap <b>Share</b> to send the link on. Anyone who has it can sign, so friends can pass it along.</li>
        <li>Tap <b>Picture</b> to make an image for Instagram or your status.</li>
        ${S.e ? (S.closed ? `<li>Signing closed on <b>${fmtDate(S.e)}</b>. The card can still be read until ${fmtDate(S.e + KEEP)}.</li>` : `<li>Friends can sign until <b>${fmtDate(S.e)}</b>. After that the card can still be read for a year.</li>`) : ''}`
    }
    const own = $('how-owner')
    if (own) {
      own.querySelector('h3').textContent = 'You made this card'
      const ps = own.querySelectorAll('p')
      if (ps[0]) ps[0].innerHTML = 'Tap <b>Share</b> for your links. To remove a note, tap the count of people who signed and choose <b>Hide</b>. You can also change the design here.'
      if (ps[1]) ps[1].textContent = 'Design:'
      if (ps[2]) ps[2].hidden = true
      const as = $('how-as')
      if (as) as.hidden = true
      const labels = new Set([...DESIGNS.map((d) => d.label.toLowerCase()), 'christmas']) // the theatre is called "Christmas" inside the card
      own.querySelectorAll('#how-occ button').forEach((b) => { b.hidden = !labels.has(b.textContent.trim().toLowerCase()) })
      if (!$('x-del')) {
        const b = document.createElement('button')
        b.id = 'x-del'
        b.className = 'sec x-danger'
        b.textContent = 'Delete this card'
        b.onclick = async () => {
          if (!confirm('Delete this card and every note on it? This cannot be undone.')) return
          try {
            await rest('DELETE', `cards/${S.id}`)
            forgetCard(S.id)
            gone()
          } catch { toast('Could not delete the card. Try again.') }
        }
        own.append(b)
      }
    }
  }

  /* ------------------------------------------------------------------ the picture (Instagram) */
  function grabCard() {
    const eng = window.__card
    const gl = $('gl')
    if (!eng || eng.flat || !gl) return null
    try {
      eng.renderNow && eng.renderNow()
      const c = document.createElement('canvas')
      c.width = gl.width
      c.height = gl.height
      c.getContext('2d').drawImage(gl, 0, 0)
      return c
    } catch { return null }
  }
  function qrCanvas(text, size) {
    const q = window.qrcode(0, 'M')
    q.addData(text)
    q.make()
    const n = q.getModuleCount()
    const c = document.createElement('canvas')
    c.width = c.height = size
    const g = c.getContext('2d')
    g.fillStyle = '#fff'
    g.fillRect(0, 0, size, size)
    const cell = size / (n + 2)
    g.fillStyle = '#111'
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(Math.floor((k + 1) * cell), Math.floor((r + 1) * cell), Math.ceil(cell), Math.ceil(cell))
    return c
  }
  function cssVar(n, d) {
    return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath()
    g.moveTo(x + r, y)
    g.arcTo(x + w, y, x + w, y + h, r)
    g.arcTo(x + w, y + h, x, y + h, r)
    g.arcTo(x, y + h, x, y, r)
    g.arcTo(x, y, x + w, y, r)
    g.closePath()
  }
  function fitText(g, text, max, px, font, pre = '') {
    g.font = `${pre}${px}px ${font}`
    while (g.measureText(text).width > max && px > 12) { px -= 2; g.font = `${pre}${px}px ${font}` }
  }
  function makePicture(kind) {
    const W = 1080
    const H = kind === 'story' ? 1920 : 1350
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const g = c.getContext('2d')
    const a = cssVar('--load1', '#3b0f1a')
    const b = cssVar('--load2', '#0b1712')
    const gold = cssVar('--gold', '#f3d27c')
    const deco = 'Limelight, "Abril Fatface", Georgia, serif'
    const ui = '"Josefin Sans", "Trebuchet MS", sans-serif'
    const bg = g.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, a)
    bg.addColorStop(1, b)
    g.fillStyle = bg
    g.fillRect(0, 0, W, H)
    // soft snow
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 140; i++) {
      g.fillStyle = `rgba(255,255,255,${0.08 + rnd() * 0.25})`
      g.beginPath()
      g.arc(rnd() * W, rnd() * H, 1.5 + rnd() * 4, 0, 6.283)
      g.fill()
    }
    const story = kind === 'story'
    let y = story ? 190 : 150
    g.textAlign = 'center'
    g.fillStyle = gold
    fitText(g, (S.cfg?.to ? `A card for ${S.cfg.to}` : 'A card for you').toUpperCase(), W - 140, story ? 70 : 60, deco)
    g.fillText((S.cfg?.to ? `A card for ${S.cfg.to}` : 'A card for you').toUpperCase(), W / 2, y)
    y += story ? 64 : 52
    g.fillStyle = 'rgba(255,255,255,.85)'
    fitText(g, S.cfg?.from ? `with love from ${S.cfg.from}` : isXmas(S.cfg?.design) ? 'Merry Christmas' : 'With love from all of us', W - 160, 36, ui)
    g.fillText(S.cfg?.from ? `with love from ${S.cfg.from}` : isXmas(S.cfg?.design) ? 'Merry Christmas' : 'With love from all of us', W / 2, y)
    // the card itself
    const shot = grabCard()
    const boxW = W - 120
    const boxH = story ? 980 : 720
    const boxY = y + (story ? 60 : 40)
    g.save()
    roundRect(g, 60, boxY, boxW, boxH, 36)
    g.fillStyle = 'rgba(0,0,0,.25)'
    g.fill()
    g.clip()
    if (shot) {
      // crop the middle of the view so the card fills the frame
      const sw = shot.width
      const sh = shot.height
      const want = boxW / boxH
      let cw = sw * 0.86
      let ch = cw / want
      if (ch > sh * 0.9) { ch = sh * 0.9; cw = ch * want }
      g.drawImage(shot, (sw - cw) / 2, (sh - ch) / 2 - sh * 0.02, cw, ch, 60, boxY, boxW, boxH)
    }
    g.restore()
    g.strokeStyle = gold
    g.lineWidth = 4
    roundRect(g, 60, boxY, boxW, boxH, 36)
    g.stroke()
    // who signed
    const names = [...S.notes.keys()].filter(visible).map((u) => S.notes.get(u).name || 'Someone')
    let ny = boxY + boxH + (story ? 90 : 70)
    if (names.length) {
      g.fillStyle = gold
      g.font = `40px ${deco}`
      g.fillText(names.length === 1 ? 'SIGNED BY 1 FRIEND' : `SIGNED BY ${names.length} FRIENDS`, W / 2, ny)
      ny += 56
      g.fillStyle = 'rgba(255,255,255,.9)'
      const line = names.slice(0, story ? 12 : 6).join(' \u00b7 ') + (names.length > (story ? 12 : 6) ? ' \u2026' : '')
      g.font = `32px ${ui}`
      const words = line.split(' ')
      let cur = ''
      const rows = []
      for (const w of words) {
        const t = cur ? cur + ' ' + w : w
        if (g.measureText(t).width > W - 200) { rows.push(cur); cur = w } else cur = t
      }
      if (cur) rows.push(cur)
      rows.slice(0, story ? 3 : 2).forEach((r) => { g.fillText(r, W / 2, ny); ny += 44 })
    }
    // brand + QR
    const qs = story ? 190 : 150
    const fy = H - qs - (story ? 90 : 60)
    const q = qrCanvas(MAKE_URL, qs)
    g.save()
    roundRect(g, 80 - 8, fy - 8, qs + 16, qs + 16, 18)
    g.fillStyle = '#fff'
    g.fill()
    g.restore()
    g.drawImage(q, 80, fy)
    g.textAlign = 'left'
    g.fillStyle = '#fff'
    g.font = `${story ? 46 : 40}px ${deco}`
    g.fillText('Make your own card', 80 + qs + 40, fy + qs * 0.42)
    g.fillStyle = gold
    fitText(g, SHORT, W - (80 + qs + 40) - 50, story ? 44 : 38, ui, '600 ')
    g.fillText(SHORT, 80 + qs + 40, fy + qs * 0.42 + (story ? 62 : 52))
    g.fillStyle = 'rgba(255,255,255,.7)'
    g.font = `${story ? 30 : 26}px ${ui}`
    g.fillText(HANDLE, 80 + qs + 40, fy + qs * 0.42 + (story ? 108 : 92))
    // corner stamp
    g.textAlign = 'right'
    g.fillStyle = 'rgba(255,255,255,.55)'
    g.font = `600 26px ${ui}`
    g.fillText('MADE WITH OTAGA.IN', W - 60, story ? 90 : 58)
    return c
  }
  const caption = () => `${S.cfg?.to ? `${S.cfg.to}\u2019s` : 'Our'} ${isXmas(S.cfg?.design) ? 'Christmas card' : 'card'} \u2728 Made with ${HANDLE} \u2014 make yours at ${SHORT} #OtagaCards`
  function openPicture() {
    const m = modal('x-picbox', `
      <h2>Picture for Instagram</h2>
      <div class="x-tabs" role="tablist"><button class="on" data-k="story">Story</button><button data-k="post">Post</button></div>
      <div class="x-prev"><img id="x-img" alt="Preview of the picture"></div>
      <div class="x-row x-go"><button class="cta" id="x-sendpic">Share picture</button><button class="sec" id="x-savepic">Save</button></div>
      <p class="x-small">Tip: open the card and turn it to the view you like first. We copy a caption with <b>${HANDLE}</b> for you to paste.</p>`, { wide: true })
    let kind = 'story'
    let blob = null
    let url = ''
    let pending = null // resolves once the current picture's file is ready
    const draw = () => {
      const c = makePicture(kind)
      url = c.toDataURL('image/jpeg', 0.9)
      $('x-img').src = url
      blob = null
      pending = new Promise((res) => c.toBlob((b) => { blob = b; res(b) }, 'image/jpeg', 0.92))
    }
    m.querySelectorAll('.x-tabs button').forEach((b) => {
      b.onclick = () => {
        m.querySelectorAll('.x-tabs button').forEach((x) => x.classList.toggle('on', x === b))
        kind = b.dataset.k
        draw()
      }
    })
    const picReady = async () => blob || (pending && (await pending))
    const file = () => new File([blob], `otaga-card-${kind}.jpg`, { type: 'image/jpeg' })
    const copyCaption = async () => { try { await navigator.clipboard.writeText(caption()); return true } catch { return false } }
    // Apps like Instagram, WhatsApp and Facebook open links in their own browser, where downloads often do
    // nothing. There (and on any phone where sharing a file isn't offered) we show the picture big instead,
    // so it can be saved by pressing and holding it.
    const inApp = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|WhatsApp|Line\/|Snapchat|; wv\)/i.test(navigator.userAgent)
    const touch = matchMedia('(pointer:coarse)').matches
    const showToSave = (copied) => {
      modal('x-savebox', `
        <h2>Save your picture</h2>
        <p>Press and hold the picture, then choose <b>Save</b> or <b>Add to Photos</b>.</p>
        <div class="x-prev"><img src="${url}" alt="Your card picture" style="-webkit-touch-callout:default;user-select:auto;-webkit-user-select:auto"></div>
        <p class="x-small">${copied ? `The caption with <b>${HANDLE}</b> is copied, ready to paste. ` : ''}${inApp ? 'If saving doesn\u2019t work here, open this page in Chrome or Safari from this app\u2019s menu and try again.' : ''}</p>`, { wide: true })
    }
    const download = () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `otaga-card-${kind}.jpg`
      document.body.append(a)
      a.click()
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000)
    }
    // on a computer the download works, so save the file; on a phone, or inside another app, show it to save
    const save = (copied) => {
      if (inApp || touch) return showToSave(copied)
      download()
      toast(copied ? `Picture saved and caption copied. Post it on Instagram and tag ${HANDLE}!` : 'Picture saved. Post it on Instagram!')
    }
    $('x-sendpic').onclick = async () => {
      if (!(await picReady())) return
      const f = file()
      if (!inApp && navigator.canShare && navigator.canShare({ files: [f] })) {
        // start copying the caption and open the share sheet in the same tap, so the browser allows both
        const copying = copyCaption()
        try {
          await navigator.share({ files: [f], title: 'My card', text: caption() })
          if (await copying) toast(`Caption copied with ${HANDLE}. Paste it in Instagram.`)
          return
        } catch (e) {
          if (e && e.name === 'AbortError') return
          return save(await copying)
        }
      }
      save(await copyCaption())
    }
    $('x-savepic').onclick = async () => {
      if (!(await picReady())) return
      save(await copyCaption())
    }
    setTimeout(draw, 30)
  }

  /* ------------------------------------------------------------------ other screens */
  function showMessage(title, text, offerNew) {
    const l = $('loading')
    if (l) l.remove()
    const m = $('x-screen') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'x-screen' }))
    m.innerHTML = `<div class="x-mid"><h1>${esc(title)}</h1><p>${esc(text)}</p>${offerNew ? '<a class="cta" href="/card/?make">Make a card</a>' : ''}<a class="x-brand" href="/">otaga.in</a></div>`
  }
  function showLocked() {
    const l = $('loading')
    if (l) l.remove()
    const m = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'x-screen' }))
    const tick = () => {
      const left = S.cfg.openOn - Date.now()
      if (left <= 0) return location.reload()
      const d = Math.floor(left / 864e5)
      const h = Math.floor((left % 864e5) / 36e5)
      const mi = Math.floor((left % 36e5) / 6e4)
      m.innerHTML = `<div class="x-mid x-env"><div class="x-envelope" aria-hidden="true">${icon('gift')}</div>
        <h1>A card for ${esc(S.cfg.to || 'you')}</h1>
        <p>${S.cfg.from ? `From ${esc(S.cfg.from)}. ` : ''}It opens on ${fmtDate(S.cfg.openOn)}.</p>
        <div class="x-count"><b>${d}</b><span>days</span><b>${h}</b><span>hours</span><b>${mi}</b><span>min</span></div>
        <a class="x-brand" href="/">otaga.in</a></div>`
    }
    tick()
    setInterval(tick, 30000)
  }

  function createScreen() {
    const l = $('loading')
    if (l) l.remove()
    const pre = params.get('d') && DESIGNS.some((x) => x.id === params.get('d')) ? params.get('d') : 'christmas'
    const now = new Date()
    const xmasDay = new Date(now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear(), 11, 25, 0, 0, 0).getTime()
    const canSurprise = xmasDay - Date.now() > 36e5 && xmasDay - Date.now() < 70 * 864e5
    const mine = myCards()
    const groups = [...new Set(DESIGNS.map((d) => d.group))]
    const m = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'x-make' }))
    m.innerHTML = `
      <header><a class="x-brand" href="/">otaga.in</a></header>
      <main>
        <h1>Make a Christmas card</h1>
        <p class="x-lead">Pick a design, share one link, and everyone signs the same 3D pop-up card. Free, no login.</p>
        <form id="x-form">
          ${groups.map((gname) => `<h3>${gname}</h3><div class="x-designs">${DESIGNS.filter((d) => d.group === gname).map((d) => `
            <label class="x-design"><input type="radio" name="design" value="${d.id}" ${d.id === pre ? 'checked' : ''}>
              <img src="img/thumb_${d.id}.jpg" alt="" loading="lazy"><b>${esc(d.label)}</b><span>${esc(d.blurb)}</span>
              <a class="x-peek" href="?design=${d.id}#demo" title="Try this design">Try it</a></label>`).join('')}</div>`).join('')}
          <div class="x-fields">
            <label>Who is it for?<input name="to" maxlength="40" placeholder="e.g. Priya, or The design team" required></label>
            <label>From<input name="from" maxlength="40" placeholder="e.g. All of us at work"></label>
            <label class="x-full">A short message (optional)<input name="msg" maxlength="120" placeholder="e.g. Merry Christmas! Thank you for a wonderful year."></label>
            ${canSurprise ? `<label class="x-check x-full"><input type="checkbox" name="surprise"> <span><b>Surprise:</b> friends sign now, and the person it\u2019s for gets their own link that opens on 25 December</span></label>` : ''}
          </div>
          <button class="cta" type="submit" id="x-create" ${ready() ? '' : 'disabled'}>Create card</button>
          ${ready() ? '' : '<p class="x-small">Card sharing is still being set up on this site. You can try every design above in the meantime.</p>'}
          <p class="x-small" id="x-err" role="alert"></p>
        </form>
        ${mine.length ? `<section class="x-mine"><h3>Your cards on this device</h3><ul>${mine.map((c) => `<li><a href="${esc(linkFor(c.id, c.key))}">${esc(c.to || 'A card')}</a><span>open until ${fmtDate(c.e)}</span></li>`).join('')}</ul></section>` : ''}
      </main>`
    m.querySelectorAll('.x-peek').forEach((a) => { a.onclick = (e) => { e.stopPropagation() } })
    $('x-form').onsubmit = async (e) => {
      e.preventDefault()
      const f = new FormData(e.target)
      const btn = $('x-create')
      btn.disabled = true
      btn.textContent = 'Creating\u2026'
      $('x-err').textContent = ''
      try {
        const me = await signIn()
        const id = toUrl(random(12))
        const keyRaw = random(32)
        const keyText = toUrl(keyRaw)
        const key = await openKey(keyRaw)
        const cfg = {
          design: String(f.get('design') || 'christmas'),
          to: String(f.get('to') || '').trim().slice(0, 40),
          from: String(f.get('from') || '').trim().slice(0, 40),
          msg: String(f.get('msg') || '').trim().slice(0, 120),
          openOn: f.get('surprise') ? xmasDay : 0,
          made: Date.now(),
        }
        const e2 = closesAt()
        // one update writes the card and this device's "last made" time; the rules allow one new card every 30 seconds
        await rest('PATCH', '', { [`cards/${id}`]: { o: me.uid, c: await seal(key, cfg), e: e2 }, [`cardMakers/${me.uid}`]: { '.sv': 'timestamp' } })
        rememberCard({ id, key: keyText, to: cfg.to, design: cfg.design, e: e2, made: cfg.made })
        sessionStorage.setItem('otagacard.justMade', id)
        location.hash = `c=${id}.${keyText}`
        location.reload()
      } catch (err) {
        btn.disabled = false
        btn.textContent = 'Create card'
        $('x-err').textContent = err.code === 'offline'
          ? 'You seem to be offline. Check your connection and try again.'
          : err.code === 'permission_denied'
            ? 'You just made a card. Wait half a minute, then try again.'
          : err.code === 'setup' || err.code === 'auth'
            ? 'Card sharing is not switched on yet. Please try again later.'
            : 'Something went wrong. Please try again.'
      }
    }
  }

  function icon(n) {
    const p = {
      share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/>',
      camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      gift: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1z"/>',
    }[n]
    return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`
  }

  /* ------------------------------------------------------------------ start */
  const addr = fromAddress()
  if (addr) {
    if (!ready()) showMessage('Cards are being set up', 'Please try this link again a little later.', false)
    else openCard(addr)
  } else if (params.has('make') || params.has('d')) {
    createScreen()
  } else {
    // the plain address (QR codes, posts, links) opens a sample card first; "Make your own" leads to the form
    startPreview(DESIGNS.some((d) => d.id === params.get('design')) ? params.get('design') : 'christmas')
  }
})()
