/*
 * Short links. The words are compressed against a fixed word list (linkWords.js) made from the starter texts,
 * so words nobody changed cost almost nothing and everyday phrases cost very little.
 */
import pako from 'pako'
import { WORDS } from './linkWords'

const dictionary = new TextEncoder().encode(WORDS)
const toUrl = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromUrl = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const parse = (bytes) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))

export const pack = (data) => toUrl(pako.deflateRaw(new TextEncoder().encode(JSON.stringify(data)), { level: 9, dictionary }))

export function unpack(code) {
  if (code.length > 20000) throw new Error('too long')
  const bytes = pako.inflateRaw(fromUrl(code), { dictionary })
  if (!bytes) throw new Error('incomplete')
  return parse(bytes)
}

/** Links made before this were plain text in base64. */
export const unpackOld = (code) => parse(fromUrl(code))
