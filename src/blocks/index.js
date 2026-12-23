/*
 * The block registry. Every block is defined once (src/blocks/sections.js) and used in three places:
 *   - the editor canvas and preview   → BlockView in ElementRenderer
 *   - the edit panel on the right      → BlockFields in PropertiesPanel (built from block.fields)
 *   - the downloaded website           → blockHTML() in codeGenerator
 */
import { BLOCK_LIST, BASE_CSS } from './sections'

export const BLOCKS = Object.fromEntries(BLOCK_LIST.map((b) => [b.type, b]))

export const isBlock = (type) => Object.prototype.hasOwnProperty.call(BLOCKS, type)

/* the section's HTML with its own styles; data-sfb lets the export keep one copy of each style per page */
export function blockHTML(el) {
  const b = BLOCKS[el.type]
  if (!b) return ''
  const props = { ...b.defaults, ...(el.props || {}) }
  let body
  try { body = b.html(props) } catch (e) { body = `<!-- ${b.type}: ${String(e && e.message)} -->` }
  return `<style data-sfb="${b.type}">${BASE_CSS}\n${b.css}</style>${body}`
}

/* library entries for elementTypes.js */
export const BLOCK_ELEMENTS = BLOCK_LIST.map((b) => ({
  type: b.type,
  label: b.label,
  description: b.description,
  group: b.group,
  isBlock: true,
  props: JSON.parse(JSON.stringify(b.defaults)),
  styles: {},
}))

/*
 * The editor canvas is narrower than a real screen, so its media queries would fire at the wrong
 * moment. For the canvas we apply each max-width rule by the device picked in the toolbar instead:
 * desktop 1280px, tablet 768px, phone 390px. The downloaded site keeps the real media queries.
 */
const DEVICE_WIDTH = { desktop: 1280, tablet: 768, mobile: 390 }
export function cssForDevice(css, device) {
  const w = DEVICE_WIDTH[device] || 1280
  let out = '', i = 0
  const re = /@media\s*\(\s*max-width\s*:\s*(\d+)px\s*\)\s*\{/g
  let m
  while ((m = re.exec(css))) {
    out += css.slice(i, m.index)
    let depth = 1, j = re.lastIndex
    while (j < css.length && depth) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++ }
    if (w <= Number(m[1])) out += css.slice(re.lastIndex, j - 1)
    i = j; re.lastIndex = j
  }
  return out + css.slice(i)
}
export function blockHTMLForDevice(el, device) {
  return blockHTML(el).replace(/(<style data-sfb="[^"]+">)([\s\S]*?)(<\/style>)/, (_, a, css, b) => a + cssForDevice(css, device) + b)
}
