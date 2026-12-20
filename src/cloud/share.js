/*
 * Share links with photos.
 *
 * Everything is locked (AES-GCM) in this browser before it is uploaded. The key is only ever in the link,
 * after the #, which browsers do not send to any server. The database holds sealed data that nobody can
 * read without the link, the site owner included.
 *
 *   surprises/{id}              the words and settings
 *   surprises/{id}/photos/{n}   one photo each
 *   surprises/{id}/wishes/{w}   wishes left by museum guests
 */
import { firebase } from './config'

const BOOK = 'shared-links-v1'
const enc = new TextEncoder()
const dec = new TextDecoder()

export const sharingReady = () => Boolean(firebase.apiKey && window.crypto && window.crypto.subtle)

/* ---------- small helpers ---------- */
function toB64(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const toUrl = (bytes) => toB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromUrl = (s) => fromB64(s.replace(/-/g, '+').replace(/_/g, '/'))
const random = (n) => window.crypto.getRandomValues(new Uint8Array(n))
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')

const openKey = (raw) => window.crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
async function seal(key, bytes) {
  const iv = random(12)
  const body = new Uint8Array(await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes))
  const out = new Uint8Array(12 + body.length)
  out.set(iv); out.set(body, 12)
  return out
}
async function unseal(key, bytes) {
  return new Uint8Array(await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12)))
}

/** Errors carry a `kind`: 'offline', 'gone' (deleted or never existed), 'locked' (wrong or cut link), 'refused'. */
function problem(kind, detail) {
  const e = new Error(detail || kind)
  e.kind = kind
  return e
}

async function call(method, path, { query = '', body } = {}) {
  const url = `https://firestore.googleapis.com/v1/projects/${firebase.projectId}/databases/(default)/documents/${path}?key=${encodeURIComponent(firebase.apiKey)}${query}`
  let res
  try {
    res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined })
  } catch { throw problem('offline') }
  if (res.status === 404) throw problem('gone')
  if (!res.ok) throw problem(res.status >= 500 ? 'offline' : 'refused', `${res.status}`)
  return res.json()
}
const str = (v) => ({ stringValue: v })
const bin = (bytes) => ({ bytesValue: toB64(bytes) })
const read = (doc, name) => fromB64((doc.fields?.[name]?.bytesValue) || '')

/* ---------- photos ---------- */
const MAX_PHOTO = 130000

/** Shrink a picture (a File or a data URL) to a JPEG data URL small enough to send over mobile data. */
export async function shrinkPhoto(source) {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source)
  try {
    const img = await loadImage(url)
    let side = 1200
    for (let tries = 0; ; tries++) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
      const g = c.getContext('2d')
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
      g.drawImage(img, 0, 0, c.width, c.height)
      const out = c.toDataURL('image/jpeg', Math.max(0.55, 0.82 - tries * 0.07))
      if (out.length * 0.75 < MAX_PHOTO || side < 500) return out
      side *= 0.86
    }
  } finally { if (typeof source !== 'string') URL.revokeObjectURL(url) }
}
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(problem('picture'))
    img.src = src
  })
}
const photoBytes = (dataUrl) => fromB64(dataUrl.slice(dataUrl.indexOf(',') + 1))

/* ---------- the links made on this device, so they can be deleted later ---------- */
export function madeLinks(kind) {
  try { return JSON.parse(localStorage.getItem(BOOK) || '[]').filter((l) => !kind || l.kind === kind) } catch { return [] }
}
export function saveBook(list) { try { localStorage.setItem(BOOK, JSON.stringify(list.slice(0, 60))) } catch { /* private mode */ } }

const base = () => window.location.origin + window.location.pathname
export const linkFor = (entry) => `${base()}#${entry.kind === 'museum' ? 'museum' : 'gift'}=${entry.id}.${entry.key}`

/**
 * Upload a surprise and return its entry { id, key, secret, kind, title }.
 * photos is an array of data URLs (or null for an empty place).
 */
export async function shareOnline({ kind, title, data, photos, onProgress, draftId }) {
  const id = toUrl(random(16)), raw = random(16), secret = toUrl(random(18))
  const key = await openKey(raw)
  const owner = str(hex(await window.crypto.subtle.digest('SHA-256', enc.encode(secret))))
  const used = photos.map((p, i) => [p, i]).filter(([p]) => p)
  let done = 0
  onProgress?.(0, used.length + 1)
  // photos first and the words last, so a link never opens half finished
  for (const [p, i] of used) {
    const data_ = bin(await seal(key, photoBytes(p)))
    await call('POST', `surprises/${id}/photos`, { query: `&documentId=${i}`, body: { fields: { data: data_, owner } } })
    onProgress?.(++done, used.length + 1)
  }
  const sealed = await seal(key, enc.encode(JSON.stringify({ v: 1, kind, data, photos: used.map(([, i]) => i) })))
  await call('POST', 'surprises', { query: `&documentId=${id}`, body: { fields: { data: bin(sealed), owner } } })
  onProgress?.(used.length + 1, used.length + 1)
  const entry = { id, key: toUrl(raw), secret, kind, title, photos: used.map(([, i]) => i), at: Date.now() }
  if (draftId) entry.draftId = draftId // Keep each local museum’s links and guestbook separate.
  saveBook([entry, ...madeLinks()])
  return entry
}

/** Open a shared link: { kind, data, photo(i) } where photo(i) resolves to a data URL, or null. */
export async function openShared(id, keyText) {
  if (!firebase.apiKey) throw problem('refused')
  let key
  try { key = await openKey(fromUrl(keyText)) } catch { throw problem('locked') }
  const doc = await call('GET', `surprises/${id}`)
  const sealed = read(doc, 'data')
  if (!sealed.length) throw problem('gone')
  let box
  try { box = JSON.parse(dec.decode(await unseal(key, sealed))) } catch { throw problem('locked') }
  return {
    kind: box.kind,
    data: box.data,
    async photo(i) {
      if (!box.photos.includes(i)) return null
      try { return `data:image/jpeg;base64,${toB64(await unseal(key, read(await call('GET', `surprises/${id}/photos/${i}`), 'data')))}` } catch { return null }
    },
  }
}

/** Erase a shared surprise: its words and photos are emptied for good, and the link stops working. */
export async function eraseShared(entry) {
  const body = { fields: { data: { bytesValue: '' }, proof: str(entry.secret) } }
  const query = '&updateMask.fieldPaths=data&updateMask.fieldPaths=proof&currentDocument.exists=true'
  const wipe = (path) => call('PATCH', path, { query, body }).catch((e) => { if (e.kind !== 'gone') throw e })
  await wipe(`surprises/${entry.id}`)
  for (const i of entry.photos) await wipe(`surprises/${entry.id}/photos/${i}`)
  saveBook(madeLinks().filter((l) => l.id !== entry.id))
}

/* ---------- wishes from museum guests ---------- */
export async function sendWish(id, keyText, wish) {
  const sealed = await seal(await openKey(fromUrl(keyText)), enc.encode(JSON.stringify(wish)))
  await call('POST', `surprises/${id}/wishes`, { body: { fields: { data: bin(sealed) } } })
}
export async function readWishes(id, keyText) {
  const key = await openKey(fromUrl(keyText))
  const res = await call('GET', `surprises/${id}/wishes`, { query: '&pageSize=100' })
  const docs = (res.documents || []).sort((a, b) => (a.createTime < b.createTime ? 1 : -1))
  const out = []
  for (const d of docs) {
    try {
      const w = JSON.parse(dec.decode(await unseal(key, read(d, 'data'))))
      if (typeof w.name === 'string' && typeof w.text === 'string') out.push({ name: w.name.slice(0, 30), text: w.text.slice(0, 160) })
    } catch { /* not sealed with this link's key: ignore it */ }
  }
  return out
}

/** Read #gift=ID.KEY or #museum=ID.KEY from the address bar. */
export function sharedFromAddress() {
  // Older invitations put the museum data itself in the hash, with no ID.key separator.
  if (window.location.hash.startsWith('#museum=') && !/^#museum=[\w-]+\./.test(window.location.hash)) return null
  const m = /^#(gift|museum)=([\w-]+)(?:\.([\w-]+))?$/.exec(window.location.hash)
  if (m) return { kind: m[1] === 'museum' ? 'museum' : 'walk', id: m[2], key: m[3] || '' }
  return /^#(gift|museum)=/.test(window.location.hash) ? { kind: 'walk', id: '', key: '' } : null
}

export function explain(e) {
  if (e.kind === 'offline') return 'Could not reach the server. Check your connection and try again.'
  if (e.kind === 'picture') return 'That picture could not be opened. Try a JPG or PNG.'
  return 'The upload was not accepted. Please try again in a little while.'
}
