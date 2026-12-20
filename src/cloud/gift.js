/*
 * Surprise-walk links with photos, kept in the Realtime Database (the same one the museum invites use).
 *
 * Everything is locked (AES-GCM) in this browser before it is uploaded. The key is only in the link, after
 * the #, which browsers never send to a server, so the database holds sealed data nobody can read without it.
 *
 *   gifts/{id}/d       the words and settings, sealed
 *   gifts/{id}/p/{n}   photo n, sealed
 *   gifts/{id}/o       a secret only the maker's device knows; it lets that device erase the link later
 *
 * database.rules.json lets anyone read d and p (useless without the key), create a gift once, and lets
 * only the holder of the secret empty it.
 */
import { DATABASE_URL } from '../utils/shareUtils'
import { madeLinks, saveBook } from './share'

const enc = new TextEncoder()
const dec = new TextDecoder()

export const giftReady = () => Boolean(window.crypto && window.crypto.subtle)

function toB64(bytes) {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const toUrl = (bytes) => toB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromUrl = (s) => fromB64(s.replace(/-/g, '+').replace(/_/g, '/'))
const random = (n) => window.crypto.getRandomValues(new Uint8Array(n))
const openKey = (raw) => window.crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
async function seal(key, bytes) {
  const iv = random(12)
  const body = new Uint8Array(await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes))
  const out = new Uint8Array(12 + body.length)
  out.set(iv); out.set(body, 12)
  return out
}
const unseal = async (key, bytes) => new Uint8Array(await window.crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12)))
const photoBytes = (dataUrl) => fromB64(dataUrl.slice(dataUrl.indexOf(',') + 1))

/** Errors carry a `kind`: 'offline', 'gone', 'locked' or 'refused', like the other share links. */
function problem(kind, detail) { const e = new Error(detail || kind); e.kind = kind; return e }
const url = (path) => `${DATABASE_URL.replace(/\/$/, '')}/gifts/${path}.json`

async function getJson(path) {
  let res
  try { res = await fetch(url(path)) } catch { throw problem('offline') }
  if (!res.ok) throw problem(res.status >= 500 ? 'offline' : 'refused', `${res.status}`)
  return res.json()
}

/* one PUT for the whole gift, so a link never opens half uploaded; XHR so the upload can show progress */
function put(path, body, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('PUT', `${url(path)}?print=silent`)
    x.setRequestHeader('Content-Type', 'application/json')
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(e.loaded, e.total) }
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(problem(x.status >= 500 ? 'offline' : 'refused', `${x.status}`)))
    x.onerror = () => reject(problem('offline'))
    x.send(JSON.stringify(body))
  })
}

/**
 * Upload a walk and return its entry { id, key, secret, kind, title, photos, at, store }.
 * photos is an array of JPEG data URLs (or null for an empty place).
 */
export async function shareGift({ title, data, photos, onProgress }) {
  const id = toUrl(random(16)), raw = random(16), secret = toUrl(random(18))
  const key = await openKey(raw)
  const used = photos.map((p, i) => [p, i]).filter(([p]) => p)
  const p = {}
  for (const [src, i] of used) p[i] = toB64(await seal(key, photoBytes(src)))
  const d = toB64(await seal(key, enc.encode(JSON.stringify({ v: 1, kind: 'walk', data, photos: used.map(([, i]) => i) }))))
  await put(id, used.length ? { d, o: secret, p } : { d, o: secret }, onProgress)
  const entry = { id, key: toUrl(raw), secret, kind: 'walk', title, photos: used.map(([, i]) => i), at: Date.now(), store: 'rtdb' }
  saveBook([entry, ...madeLinks()])
  return entry
}

/** Open a walk: { kind, data, photo(i) } where photo(i) resolves to a data URL, or null. */
export async function openGift(id, keyText) {
  let key
  try { key = await openKey(fromUrl(keyText)) } catch { throw problem('locked') }
  const d = await getJson(`${id}/d`)
  if (typeof d !== 'string' || !d) throw problem('gone')
  let box
  try { box = JSON.parse(dec.decode(await unseal(key, fromB64(d)))) } catch { throw problem('locked') }
  const want = new Set(box.photos || []), asked = new Map()
  const fetchPhoto = async (i) => {
    try {
      const s = await getJson(`${id}/p/${i}`)
      return typeof s === 'string' ? `data:image/jpeg;base64,${toB64(await unseal(key, fromB64(s)))}` : null
    } catch { return null }
  }
  return {
    kind: 'walk',
    data: box.data,
    // each photo is fetched once, however often it is asked for
    photo(i) {
      if (!want.has(i)) return Promise.resolve(null)
      if (!asked.has(i)) asked.set(i, fetchPhoto(i))
      return asked.get(i)
    },
  }
}

/** Empty a walk for good: its words and photos are removed and the link stops opening. */
export async function eraseGift(entry) {
  let res
  try {
    res = await fetch(url(entry.id), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ d: null, p: null, x: entry.secret }) })
  } catch { throw problem('offline') }
  if (!res.ok) throw problem(res.status >= 500 ? 'offline' : 'refused', `${res.status}`)
  saveBook(madeLinks().filter((l) => l.id !== entry.id))
}
