import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { generatePageHTML, getPageFilename, BASE_CSS, BASE_JS } from './codeGenerator'
import { generateCSSForElements, generateThemeCSS } from './styleUtils'

export async function downloadSite(state, uploadedImages = []) {
  const pages = state.pages || []
  const theme = state.theme || null
  const zip = new JSZip()

  // Build a map from blob objectUrl → { name, file } for quick lookup
  const blobMap = new Map()
  uploadedImages.forEach(({ objectUrl, name, file }) => {
    blobMap.set(objectUrl, { name, file })
  })

  // Replace blob: URLs in all pages with relative paths (images/filename)
  // and collect the unique image files that are actually used
  const usedImages = new Map() // name → File
  const resolvedPages = pages.map((page) => resolvePageBlobs(page, blobMap, usedImages, state.components || []))

  // Generate HTML for each page (using resolved paths)
  resolvedPages.forEach((page) => {
    const html = keepFirstBlockStyles(generatePageHTML(page, resolvedPages, theme))
    zip.file(getPageFilename(page), html)
  })

  // Add uploaded image files into images/ folder
  const imageFolder = zip.folder('images')
  for (const [name, file] of usedImages) {
    const arrayBuffer = await file.arrayBuffer()
    imageFolder.file(name, arrayBuffer)
  }

  // Add shared CSS and JS
  const allElements = resolvedPages.reduce((acc, page) => [...acc, ...page.elements], [])
  const themeCSS = generateThemeCSS(theme)
  const dynamicCSS = generateCSSForElements(allElements, state.components || [])
  zip.file('styles.css', BASE_CSS + '\n/* Theme Variables */\n' + themeCSS + '\n/* Generated Styles */\n' + dynamicCSS)
  zip.file('script.js', BASE_JS)

  // Add README
  zip.file('README.md', generateReadme(resolvedPages, usedImages.size))

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
  saveAs(blob, 'my-website.zip')
}

// Deep-replace all blob: URL strings in an element's props (and nested arrays)
function resolvePageBlobs(page, blobMap, usedImages, components) {
  return {
    ...page,
    elements: page.elements.map((el) => resolveElementBlobs(el, blobMap, usedImages, components)),
  }
}

function resolveElementBlobs(el, blobMap, usedImages, components) {
  const newProps = resolveProps(el.props || {}, blobMap, usedImages)
  const newEl = { ...el, props: newProps, allComponents: components }
  if (el.children) {
    newEl.children = el.children.map((child) => resolveElementBlobs(child, blobMap, usedImages, components))
  }
  return newEl
}

function resolveProps(props, blobMap, usedImages) {
  const out = {}
  for (const [key, val] of Object.entries(props)) {
    out[key] = resolveValue(val, blobMap, usedImages)
  }
  return out
}

function resolveValue(val, blobMap, usedImages) {
  if (typeof val === 'string' && val.startsWith('blob:')) {
    const info = blobMap.get(val)
    if (info) {
      usedImages.set(info.name, info.file)
      return 'images/' + info.name
    }
    return val
  }
  if (Array.isArray(val)) {
    return val.map((item) => {
      if (item && typeof item === 'object') return resolveProps(item, blobMap, usedImages)
      return resolveValue(item, blobMap, usedImages)
    })
  }
  return val
}

function generateReadme(pages, imageCount) {
  const pageList = pages.map((p) => `- ${getPageFilename(p)} (${p.name})`).join('\n')
  const imageNote = imageCount > 0 ? `- images/ — ${imageCount} uploaded image(s)\n` : ''
  return `# My Website
Generated with SiteForge - Free Website Builder

## Files
${pageList}
- styles.css — All styles
- script.js — JavaScript functionality
${imageNote}
## Getting Started
1. Extract this ZIP file
2. Open index.html in your browser to preview
3. Upload all files to your web hosting provider

## Deployment Options
- **GitHub Pages** — Upload to a GitHub repo and enable Pages
- **Netlify** — Drag and drop the folder to netlify.com/drop
- **Vercel** — Import to vercel.com
- **Traditional hosting** — Upload via FTP to your hosting provider

Happy building! 🚀
`
}

/* each ready-made block carries its styles; a page only needs one copy per block type */
function keepFirstBlockStyles(html) {
  const seen = new Set()
  let base = false
  return html.replace(/<style data-sfb="([^"]+)">([\s\S]*?)<\/style>/g, (m, type, css) => {
    if (seen.has(type)) return ''
    seen.add(type)
    if (base) css = css.replace(/^\.sfb\{--sfb-a[\s\S]*?\.sfb-ph em\{font-style:normal\}\n?/, '')
    base = true
    return `<style data-sfb="${type}">${css}</style>`
  })
}
