import { DATABASE_URL } from '../utils/shareUtils'

let connection
function database() {
  if (!connection) connection = new Promise((resolve, reject) => {
    const request = indexedDB.open('museum-library', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('museums', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  return connection
}
async function transaction(mode, action) {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('museums', mode)
    const request = action(tx.objectStore('museums'))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error)
  })
}
export function saveMuseum(draft, config) {
  return transaction('readwrite', store => store.put({ ...draft, config, updated: Date.now() }))
}
export async function createMuseum(name, config = null, id = crypto.randomUUID()) {
  const keys = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1,0,1]), hash: 'SHA-256' }, false, ['encrypt','decrypt'])
  const publicKey = await crypto.subtle.exportKey('jwk', keys.publicKey)
  const draft = { id, name, config, updated: Date.now(), privateKey: keys.privateKey, publicKey: JSON.stringify(publicKey) }
  await transaction('readwrite', store => store.add(draft))
  return draft
}
export async function museums() {
  const list = await transaction('readonly', store => store.getAll())
  const old = localStorage.getItem('wedding-museum-v1')
  if (old && !list.some(item => item.id === 'original')) {
    try {
      const config = JSON.parse(old)
      await createMuseum(config.name1 || 'My first museum', config, 'original')
      return museums()
    } catch (error) {
      if (error.name !== 'ConstraintError' && !(error instanceof SyntaxError)) throw error
    }
  }
  return list.sort((a,b) => b.updated - a.updated)
}
const address = id => DATABASE_URL.replace(/\/$/,'') + '/museumReplies/' + encodeURIComponent(id) + '.json'
export async function reply(config, name, attending) {
  if (!config?.replyBoard || !config?.replyKey) {
    throw Error('RSVP is not enabled for this invitation.')
  }
  const storageKey = 'museum-guest-' + config.replyBoard
  const guest = localStorage.getItem(storageKey) || crypto.randomUUID()
  localStorage.setItem(storageKey, guest)
  const key = await crypto.subtle.importKey('jwk', JSON.parse(config.replyKey), { name:'RSA-OAEP', hash:'SHA-256' }, false, ['encrypt'])
  const data = new TextEncoder().encode(JSON.stringify([guest,name.trim(),attending]))
  const encrypted = await crypto.subtle.encrypt({name:'RSA-OAEP'},key,data)
  const response = await fetch(address(config.replyBoard), {method:'POST',body:JSON.stringify(btoa(String.fromCharCode(...new Uint8Array(encrypted))))})
  if (!response.ok) throw Error('Unable to save your RSVP.')
}
export async function replies(draft) {
  const board = draft.id === 'original' ? JSON.parse(draft.publicKey).n.slice(0,32) : draft.id
  const res = await fetch(address(board))
  if (!res.ok) throw Error('Could not load replies.')
  const records = await res.json()
  const latest = new Map()
  for (const id of Object.keys(records || {}).sort()) {
    try {
      const bytes = Uint8Array.from(atob(records[id]), c=>c.charCodeAt(0))
      const plain = await crypto.subtle.decrypt({name:'RSA-OAEP'}, draft.privateKey, bytes)
      const [guest,name,attending] = JSON.parse(new TextDecoder().decode(plain))
      if (typeof name === 'string' && typeof attending === 'boolean') latest.set(guest,{name,attending})
    } catch { /* Ignore unreadable submissions. */ }
  }
  return [...latest.values()]
}
