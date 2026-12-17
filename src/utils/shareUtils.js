/**
 * Utility to encode and compress project data into shareable URL links
 * using native browser CompressionStream (gzip) with base64url encoding.
 * Completely zero backend, zero server costs, and 100% client-side.
 */

export async function compressProject(projectData) {
  try {
    // Only package the essential project state to minimize size
    const payload = {
      id: projectData.id,
      name: projectData.name || 'Shared Website',
      pages: projectData.pages || [],
      theme: projectData.theme || {},
      components: projectData.components || [],
      currentPageId: projectData.currentPageId || projectData.pages?.[0]?.id,
    }

    const jsonStr = JSON.stringify(payload)

    if (typeof CompressionStream !== 'undefined') {
      const stream = new Blob([jsonStr]).stream()
      const compressedStream = stream.pipeThrough(new CompressionStream('gzip'))
      const response = new Response(compressedStream)
      const blob = await response.blob()
      const buffer = await blob.arrayBuffer()

      const bytes = new Uint8Array(buffer)
      let binary = ''
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i])
      }
      const b64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      return 'gz_' + b64
    } else {
      // Fallback for older browsers
      const b64 = btoa(unescape(encodeURIComponent(jsonStr))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      return 'b64_' + b64
    }
  } catch (err) {
    console.error('Failed to compress project:', err)
    throw new Error('Could not create shareable link: ' + err.message)
  }
}

export async function decompressProject(str) {
  if (!str) return null
  try {
    if (str.startsWith('gz_')) {
      const base64 = str.slice(3).replace(/-/g, '+').replace(/_/g, '/')
      const binary = atob(base64)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      if (typeof DecompressionStream !== 'undefined') {
        const stream = new Blob([bytes]).stream()
        const decompressedStream = stream.pipeThrough(new DecompressionStream('gzip'))
        const response = new Response(decompressedStream)
        return await response.json()
      }
    } else if (str.startsWith('b64_')) {
      const base64 = str.slice(4).replace(/-/g, '+').replace(/_/g, '/')
      const jsonStr = decodeURIComponent(escape(atob(base64)))
      return JSON.parse(jsonStr)
    }

    // Generic fallback: try raw base64 or URI encoded string
    try {
      const base64 = str.replace(/-/g, '+').replace(/_/g, '/')
      const jsonStr = decodeURIComponent(escape(atob(base64)))
      return JSON.parse(jsonStr)
    } catch {
      return JSON.parse(decodeURIComponent(str))
    }
  } catch (err) {
    console.error('Failed to decompress project:', err)
    return null
  }
}

/**
 * Generate a complete shareable URL for the given project.
 */
export async function generateShareUrl(projectData) {
  const compressed = await compressProject(projectData)
  const base = window.location.origin + window.location.pathname
  // Use hash by default so payload is 100% client-side and never hits the server
  const url = `${base}#view=${compressed}`
  const sizeKb = (url.length / 1024).toFixed(1)
  const isLarge = url.length > 28000
  return { url, compressed, sizeKb, isLarge }
}

/**
 * Inspect the current browser URL to see if a shared site is requested.
 */
export async function getSharedProjectFromUrl() {
  if (typeof window === 'undefined') return null

  // Check URL Hash first (#view=...)
  const hash = window.location.hash
  if (hash && hash.includes('view=')) {
    const raw = hash.split('view=')[1]?.split('&')[0]
    if (raw) return await decompressProject(raw)
  }

  // Check URL Query string (?view=...)
  const searchParams = new URLSearchParams(window.location.search)
  const queryView = searchParams.get('view')
  if (queryView) {
    return await decompressProject(queryView)
  }

  return null
}

const PHOTO_MIME = ['image/jpeg', 'image/webp']

function b64urlToBytes(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Returns a sparse array: photos[index] = { src: dataURL } */
export function unpackMuseumPhotos(str) {
  const photos = []
  try {
    const buf = b64urlToBytes(str)
    if (buf[0] !== 1) return photos
    let o = 1
    while (o + 5 <= buf.length) {
      const index = buf[o++]
      const type = buf[o++]
      const len = (buf[o] << 16) | (buf[o + 1] << 8) | buf[o + 2]
      o += 3
      if (o + len > buf.length || index > 50) break
      const mime = PHOTO_MIME[type] || 'image/jpeg'
      photos[index] = { src: `data:${mime};base64,` + btoa(Array.from(buf.subarray(o, o + len), c => String.fromCharCode(c)).join('')) }
      o += len
    }
  } catch (err) {
    console.warn('Could not read photos from link:', err)
  }
  return photos
}

export const DATABASE_URL = import.meta.env.VITE_MUSEUM_DATABASE_URL ||
  'https://otagastudio-default-rtdb.asia-southeast1.firebasedatabase.app'
const museumFields = [
  'theme', 'age', 'name1', 'name2', 'style1', 'style2', 'color1', 'color2',
  'host', 'line', 'date', 'time', 'venue', 'city', 'rsvp', 'message', 'wishBoardId', 'replyBoard', 'replyKey',
]
const maxInvitationSize = 8 * 1024 * 1024
const validPhoto = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+=*$/

function museumSnapshot(config) {
  if (!Array.isArray(config?.photos) || config.photos.length > 9) {
    throw new Error('The museum photo list is invalid.')
  }
  const snapshot = {}
  for (const key of museumFields) {
    if (typeof config[key] === 'string') snapshot[key] = config[key]
  }
  snapshot.photos = config.photos.map(photo => {
    if (!photo || typeof photo.caption !== 'string' ||
        (photo.src != null && (typeof photo.src !== 'string' || !validPhoto.test(photo.src)))) {
      throw new Error('A wall photo could not be saved. Please select it again.')
    }
    return { caption: photo.caption, src: photo.src || null }
  })
  return snapshot
}

function invitationEndpoint(id) {
  return `${DATABASE_URL.replace(/\/$/, '')}/museumInvites/${id}.json`
}

export async function generateMuseumShareUrl(config) {
  const payload = JSON.stringify(museumSnapshot(config))
  if (new Blob([payload]).size > maxInvitationSize) {
    throw new Error('These photos are too large to share together. Please use smaller images.')
  }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), byte =>
    byte.toString(16).padStart(2, '0')).join('')
  const response = await fetch(invitationEndpoint(id) + '?print=silent', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error('Could not save this invitation. Please try again.')
  const url = new URL('/', window.location.origin)
  url.searchParams.set('m', id)
  return url.href
}

export async function getSharedMuseumFromUrl() {
  const query = new URLSearchParams(window.location.search)
  if (query.has('m')) {
    const id = query.get('m')
    if (!/^[a-f0-9]{24}$/.test(id)) throw new Error('This invitation link is incomplete.')
    const response = await fetch(invitationEndpoint(id))
    if (!response.ok) throw new Error('The museum could not be loaded. Please try again.')
    const payload = await response.json()
    if (payload === null) throw new Error('This invitation could not be found. Ask the sender for a new link.')
    if (typeof payload !== 'string') throw new Error('This invitation could not be read.')
    return museumSnapshot(JSON.parse(payload))
  }

  // Older invitations carried the config and optional photos in the URL itself.
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const params = hash.has('museum') ? hash : query
  if (!params.has('museum')) return null
  const config = await decompressProject(params.get('museum'))
  if (!config) throw new Error('This invitation link is incomplete. Ask the sender for a new link.')
  if (params.has('p')) config.photos = unpackMuseumPhotos(params.get('p'))
  return config
}
