import { htmlGenerators } from './generator/html/index.js';
import { isBlock, blockHTML } from '../blocks'
/**
 * Generates clean HTML/CSS code from builder state.
 */

export function stylesToInline(styles) {
  return Object.entries(styles || {})
    .map(([k, v]) => {
      const kebab = k.replace(/([A-Z])/g, (m) => `-${m.toLowerCase()}`)
      return `${kebab}: ${v}`
    })
    .join('; ')
}

/** Normalize "/" to "index.html" so links work when opened as local files */
export function normalizeHref(href) {
  if (!href || href === '#') return href || '#'
  if (href === '/') return 'index.html'
  if (href.startsWith('#') && href.length > 1) {
    const id = href.substring(1)
    if (!/^[a-zA-Z]/.test(id)) return `#el-${id}`
  }
  return href
}

export function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function slugify(str) {
  return str.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
}

export function getPageFilename(page) {
  return page.name.toLowerCase() === 'home' ? 'index.html' : slugify(page.name) + '.html'
}

// ── Sidebar icon SVGs (same logic as React component) ────────────────────────
export function getSidebarIconSVG(text, size = 18) {
  const t = (text || '').toLowerCase()
  const attrs = `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="${size}" height="${size}"`
  if (t.includes('home') || t.includes('dashboard') || t.includes('overview'))
    return `<svg ${attrs}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>`
  if (t.includes('setting'))
    return `<svg ${attrs}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`
  if (t.includes('user') || t.includes('team') || t.includes('people'))
    return `<svg ${attrs}><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
  if (t.includes('analytic') || t.includes('report') || t.includes('stat') || t.includes('chart'))
    return `<svg ${attrs}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`
  if (t.includes('inbox') || t.includes('message') || t.includes('mail'))
    return `<svg ${attrs}><polyline points="22,12 16,12 14,15 10,15 8,12 2,12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>`
  if (t.includes('product') || t.includes('store') || t.includes('shop'))
    return `<svg ${attrs}><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`
  if (t.includes('file') || t.includes('doc') || t.includes('page'))
    return `<svg ${attrs}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>`
  if (t.includes('search') || t.includes('explore'))
    return `<svg ${attrs}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`
  return `<svg ${attrs}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
}

// ── Sidebar HTML builder ──────────────────────────────────────────────────────
function generateSidebarNavHTML(sidebarEl, currentFile, isTabs) {
  const props = sidebarEl.props || {}
  const styles = sidebarEl.styles || {}
  const links = props.links || []
  const brand = props.brand || 'Dashboard'
  const accentColor = props.sidebarAccent || '#818cf8'
  const navBg = styles.backgroundColor || '#1e1b4b'
  const textColor = styles.color || '#c7d2fe'
  const userInitials = props.sidebarUserInitials || 'AB'
  const userName = props.sidebarUserName || 'Admin User'
  const userRole = props.sidebarUserRole || 'Administrator'
  const brandInitial = brand.charAt(0).toUpperCase()

  if (isTabs) {
    const linksHTML = links.map((link) => {
      const href = normalizeHref(link.href)
      const isActive = href === currentFile
      return `    <a href="${href}" class="sbt-link${isActive ? ' active' : ''}" title="${escHtml(link.text)}" style="color:${isActive ? accentColor : textColor};border-left:3px solid ${isActive ? accentColor : 'transparent'};background:${isActive ? accentColor + '18' : 'transparent'}">${getSidebarIconSVG(link.text)}</a>`
    }).join('\n')

    return `<aside class="sbt-nav" id="sbtNav" style="background-color:${navBg}">
  <div class="sbt-brand" style="background-color:${accentColor}">${brandInitial}</div>
  <div class="sbt-sep" style="background-color:rgba(255,255,255,0.1)"></div>
  <nav class="sbt-links">
${linksHTML}
  </nav>
  <div class="sbt-user" style="background-color:${accentColor}40;color:${accentColor};border:2px solid ${accentColor}50">${userInitials}</div>
</aside>`
  }

  // Full sidebar
  const linksHTML = links.map((link) => {
    const href = normalizeHref(link.href)
    const isActive = href === currentFile
    return `    <a href="${href}" class="sb-link${isActive ? ' active' : ''}" style="color:${isActive ? '#fff' : textColor};background:${isActive ? accentColor : 'transparent'}">
      <span class="sb-icon">${getSidebarIconSVG(link.text)}</span>
      <span class="sb-label">${escHtml(link.text)}</span>
    </a>`
  }).join('\n')

  return `<aside class="sb-nav" id="sbNav" style="background-color:${navBg}">
  <div class="sb-header" style="border-bottom:1px solid rgba(255,255,255,0.07)">
    <div class="sb-brand" style="color:#fff">${escHtml(brand)}</div>
    <button class="sb-collapse-btn" id="sbCollapseBtn" onclick="sbToggleCollapse()" title="Collapse sidebar" style="color:${textColor}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>
    </button>
  </div>
  <nav class="sb-links">
${linksHTML}
  </nav>
  <div class="sb-user" style="border-top:1px solid rgba(255,255,255,0.07)">
    <div class="sb-avatar" style="background-color:${accentColor}55;color:${accentColor}">${userInitials}</div>
    <div class="sb-user-info">
      <strong style="color:#fff">${escHtml(userName)}</strong>
      <small style="color:${textColor};opacity:0.6">${escHtml(userRole)}</small>
    </div>
  </div>
</aside>`
}

export function generateElementHTML(el, idx) {
  if (el.props?.hidden) return '';
  const { type, props, styles } = el
  const inlineStyle = stylesToInline(styles)
  const sAttr = inlineStyle ? ` style="${inlineStyle}"` : ''

  // Navbar types that should NOT get a section id wrapper
  const NAVBAR_TYPES = new Set([
    'navbar', 'puzzle-navbar', 'trend-navbar', 'food-navbar',
    'agensea-navbar', 'creative-navbar', 'qi-navbar', 'solemate-navbar',
    'homehero-navbar', 'moco-navbar', 'lumora-navbar',
  ])

  // Compute the inner HTML, then wrap with id so anchor links (#element-id) work in downloads
  const innerHtml = (() => {

    const generator = isBlock(type) ? blockHTML : (htmlGenerators[type] || htmlGenerators['default']);
    if (generator) {
      return generator(el, idx, el.allPages);
    }
    return `<!-- unknown element type: ${type} -->`;
  })() // end IIFE

  // Wrap non-navbar elements with a div id so section anchor links work in downloads
  // Prefix UUID ids with 'el-' so they are valid CSS selectors (UUIDs can start with digits)
  if (!NAVBAR_TYPES.has(type) && innerHtml) {
    const safeId = /^[a-zA-Z]/.test(el.id) ? el.id : `el-${el.id}`
    return `<div id="${safeId}">${innerHtml}</div>`
  }
  return innerHtml || ''
}

// ── Full sidebar-layout page HTML ─────────────────────────────────────────────

/*
 * The <head> lines that search engines and link previews read: title, description, share picture,
 * icon and language, from the project's Site settings (theme.site) and the page's own title/description.
 */
export function seoHead(page, allPages, theme, fallbackTitle) {
  const site = (theme && theme.site) || {}
  const isHome = !allPages || !allPages.length || allPages[0].id === page.id
  const title = (page.seoTitle || '').trim() ||
    (site.name ? (isHome ? site.name : `${page.name} · ${site.name}`) : fallbackTitle)
  const desc = ((page.seoDescription || '').trim() || (site.description || '').trim()).slice(0, 300)
  const img = (site.image || '').trim()
  const icon = (site.icon || '').trim()
  const iconHref = !icon ? '' : /^(https?:|data:|\/|\.)/.test(icon) || /\.(png|svg|ico|jpg|jpeg|webp)$/i.test(icon)
    ? icon
    : `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${icon}</text></svg>`)}`
  const lines = [`<title>${escHtml(title)}</title>`]
  if (desc) lines.push(`<meta name="description" content="${escHtml(desc)}" />`)
  lines.push(`<meta property="og:type" content="website" />`, `<meta property="og:title" content="${escHtml(title)}" />`)
  if (site.name) lines.push(`<meta property="og:site_name" content="${escHtml(site.name)}" />`)
  if (desc) lines.push(`<meta property="og:description" content="${escHtml(desc)}" />`)
  if (img) lines.push(`<meta property="og:image" content="${escHtml(img)}" />`, `<meta name="twitter:card" content="summary_large_image" />`)
  if (iconHref) lines.push(`<link rel="icon" href="${escHtml(iconHref)}" />`)
  return lines.join('\n  ')
}

function generateSidebarPageHTML(page, allPages, sidebarEl, mainEls, theme) {
  const props = sidebarEl.props || {}
  const styles = sidebarEl.styles || {}
  const isTabs = props.navTemplate === 'sidebar-tabs'
  const brand = props.brand || 'Dashboard'
  const navBg = styles.backgroundColor || '#1e1b4b'
  const accentColor = props.sidebarAccent || '#818cf8'
  const contentBg = props.sidebarContentBg || (page.canvasBg || '#ffffff')

  const currentFile = getPageFilename(page)
  const sidebarHTML = generateSidebarNavHTML(sidebarEl, currentFile, isTabs)
  const mainHTML = mainEls.map((el, i) => generateElementHTML(el, i)).join('\n\n')

  const mobileBrandInitial = brand.charAt(0).toUpperCase()

  return `<!DOCTYPE html>
<html lang="${escHtml((theme && theme.site && theme.site.lang) || 'en')}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${seoHead(page, allPages, theme, `${page.name} — ${brand}`)}
  <link rel="stylesheet" href="styles.css" />
  ${page.elements.some(e => ['trusted-brands', 'skyline-hero'].includes(e.type)) ? '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />' : ''}
  ${page.elements.some(e => e.type === 'skyline-hero') ? '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">' : ''}
  ${page.elements.some(e => ['veluno-navbar', 'veluno-hero', 'winzy-navbar', 'winzy-hero'].includes(e.type)) ? '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600;700&display=swap" rel="stylesheet">' : ''}
  <style>${BASE_CSS}</style>
</head>
<body class="sb-page" style="background-color:${contentBg}">

<!-- ── Mobile top bar ─────────────────────────── -->
<div class="sb-mobile-bar" id="sbMobileBar" style="background-color:${navBg}">
  <button class="sb-menu-btn" id="sbMenuBtn" onclick="sbOpenMobile()" aria-label="Open menu">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="20" height="20">
      <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
    </svg>
  </button>
  <span class="sb-mobile-brand" style="color:#fff">${escHtml(brand)}</span>
</div>

<!-- ── Page layout ────────────────────────────── -->
<div class="sb-layout">

  <!-- Sidebar -->
  ${sidebarHTML}

  <!-- Mobile backdrop -->
  <div class="sb-backdrop" id="sbBackdrop" onclick="sbCloseMobile()"></div>

  <!-- Main content -->
  <main class="sb-main" style="background-color:${contentBg}">
${mainHTML || `    <div style="padding:60px 40px; text-align:center; color:#9ca3af;">No content on this page yet.</div>`}
  </main>

</div>

<script src="script.js"></script>
<script>${BASE_JS}</script>
</body>
</html>`
}

const BASE_CSS = `/* Generated by SiteForge */
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=Inter:wght@300;400&display=swap');
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, sans-serif;
  line-height: 1.6;
  color: #333;
}

/* ── Sidebar layout ─────────────────────────────────────────────────────── */
.sb-page { overflow-x: hidden; }
.sb-layout { display: flex; min-height: 100vh; }
.sb-main { flex: 1; min-width: 0; overflow: hidden; }

/* Mobile top bar (hidden on desktop) */
.sb-mobile-bar {
  display: none;
  align-items: center;
  gap: 12px;
  padding: 0 16px;
  height: 52px;
  position: sticky;
  top: 0;
  z-index: 20;
}
.sb-menu-btn {
  background: rgba(255,255,255,0.12);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  color: #fff;
  padding: 7px 9px;
  display: flex;
  align-items: center;
  line-height: 0;
  flex-shrink: 0;
}
.sb-mobile-brand { font-weight: 700; font-size: 0.92rem; }
.sb-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.55);
  z-index: 25;
}
.sb-backdrop.active { display: block; }

/* ── Full sidebar nav ───────────────────────────────────────────────────── */
.sb-nav {
  width: 220px;
  min-width: 220px;
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow: hidden;
  transition: width 0.25s cubic-bezier(0.4,0,0.2,1);
  z-index: 10;
  font-family: system-ui, -apple-system, sans-serif;
}
.sb-nav.collapsed { width: 60px; min-width: 60px; }
.sb-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 14px;
  min-height: 60px;
  flex-shrink: 0;
}
.sb-brand { font-weight: 800; font-size: 1.05rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sb-nav.collapsed .sb-brand { display: none; }
.sb-collapse-btn {
  background: rgba(255,255,255,0.08);
  border: none;
  border-radius: 8px;
  cursor: pointer;
  padding: 6px 8px;
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
.sb-links {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 8px;
  flex: 1;
  overflow-y: auto;
}
.sb-link {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 12px;
  border-radius: 9px;
  text-decoration: none;
  font-weight: 500;
  font-size: 0.875rem;
  transition: all 0.15s;
  white-space: nowrap;
  overflow: hidden;
}
.sb-link:hover { opacity: 0.85; }
.sb-icon { flex-shrink: 0; display: flex; opacity: 0.65; }
.sb-link.active .sb-icon { opacity: 1; }
.sb-label { overflow: hidden; text-overflow: ellipsis; }
.sb-nav.collapsed .sb-label { display: none; }
.sb-nav.collapsed .sb-link { justify-content: center; padding: 10px 0; gap: 0; }
.sb-user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 10px;
  flex-shrink: 0;
}
.sb-avatar {
  width: 32px; height: 32px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-weight: 700; font-size: 0.7rem; flex-shrink: 0;
}
.sb-user-info { overflow: hidden; }
.sb-user-info strong { display: block; font-size: 0.8rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sb-user-info small { font-size: 0.7rem; opacity: 0.6; }
.sb-nav.collapsed .sb-user-info { display: none; }
.sb-nav.collapsed .sb-user { justify-content: center; gap: 0; }

/* ── Tab-rail sidebar nav ───────────────────────────────────────────────── */
.sbt-nav {
  width: 52px;
  min-width: 52px;
  display: flex;
  flex-direction: column;
  align-items: center;
  position: sticky;
  top: 0;
  height: 100vh;
  overflow: hidden;
  z-index: 10;
  font-family: system-ui, -apple-system, sans-serif;
}
.sbt-brand {
  width: 32px; height: 32px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  font-weight: 800; font-size: 0.85rem; color: #fff;
  margin: 14px 0 8px; flex-shrink: 0;
}
.sbt-sep { width: 28px; height: 1px; margin-bottom: 8px; flex-shrink: 0; }
.sbt-links {
  display: flex; flex-direction: column; gap: 2px;
  width: 100%; flex: 1; overflow-y: auto;
}
.sbt-link {
  width: 100%; height: 40px;
  display: flex; align-items: center; justify-content: center;
  text-decoration: none;
  transition: all 0.15s; flex-shrink: 0;
  opacity: 0.6;
}
.sbt-link.active { opacity: 1; }
.sbt-link:hover { opacity: 0.85; background: rgba(255,255,255,0.07); }
.sbt-user {
  width: 30px; height: 30px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  font-weight: 700; font-size: 0.68rem;
  margin: 8px 0 14px; flex-shrink: 0;
}

/* Responsive — sidebar */
@media (max-width: 768px) {
  .sb-mobile-bar { display: flex; }
  .sb-layout { display: block; }
  .sb-main { padding-top: 0; }
  .sb-nav, .sbt-nav {
    position: fixed;
    top: 0; left: 0; bottom: 0;
    height: 100vh;
    transform: translateX(-100%);
    transition: transform 0.25s cubic-bezier(0.4,0,0.2,1);
    z-index: 30;
  }
  .sb-nav.mobile-open, .sbt-nav.mobile-open { transform: translateX(0); }
}

/* ── Navbar ─────────────────────────────────────────────────────────────── */
.site-nav { position: relative; }
.nav-layout-classic { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.nav-layout-centered { display: flex; flex-direction: column; align-items: center; }
.nav-layout-centered .nav-brand { margin-bottom: 14px; }
.nav-layout-split { display: flex; align-items: center; }
.nav-split-left { flex: 1; display: flex; justify-content: flex-end; padding-right: 24px; }
.nav-split-right { flex: 1; display: flex; justify-content: flex-start; padding-left: 24px; }
.nav-brand { font-weight: 700; font-size: 1.2rem; display: flex; align-items: center; gap: 10px; }
.nav-brand-icon { width: 34px; height: 34px; border-radius: 9px; background: #4f6ef7; display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1rem; color: #fff; flex-shrink: 0; }
.nav-effect-glass { backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border-bottom: 1px solid rgba(255,255,255,0.15); }
.nav-effect-bold { border-bottom: 3px solid #4f6ef7; }
.nav-links { display: flex; gap: 24px; list-style: none; padding: 0; margin: 0; flex-wrap: wrap; align-items: center; }
.nav-links a { text-decoration: none; color: inherit; opacity: 0.85; transition: all 0.2s; }
.nav-links a:hover, .nav-links a.active { opacity: 1; }
.nav-links-pill { gap: 6px; }
.nav-links-pill a { font-size: 0.85rem; font-weight: 600; padding: 7px 18px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.2); opacity: 1; background: rgba(255,255,255,0.12); }
.nav-links-pill a.active { background: #4f6ef7; color: #fff !important; border-color: transparent; }
.nav-links-ghost { gap: 6px; }
.nav-links-ghost a { font-size: 0.87rem; font-weight: 500; padding: 6px 14px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.25); }
.nav-links-ghost a.active, .nav-links-ghost a:hover { background: rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.4); opacity: 1; }
.nav-links-underline { gap: 0; }
.nav-links-underline a { font-size: 0.88rem; font-weight: 400; opacity: 0.75; padding-bottom: 2px; border-bottom: 1px solid rgba(255,255,255,0.4); }
.nav-links-underline a.active { opacity: 1; font-weight: 600; border-bottom-width: 2px; }
.nav-sep { opacity: 0.25; padding: 0 8px; font-size: 0.65rem; }
.nav-links-uppercase a { font-size: 0.76rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.8; }
.nav-links-uppercase a.active { opacity: 1; }
.nav-hamburger { display: none; background: none; border: none; cursor: pointer; font-size: 1.4rem; color: inherit; padding: 4px 8px; }
.nav-mobile-menu { overflow: hidden; max-height: 0; transition: max-height 0.32s cubic-bezier(0.4,0,0.2,1); }
.nav-mobile-menu.open { max-height: 480px; }
.nav-mobile-menu ul { list-style: none; padding: 8px 20px 16px; margin: 0; }
.nav-mobile-menu li { border-bottom: 1px solid rgba(255,255,255,0.08); }
.nav-mobile-menu a { display: block; padding: 13px 4px; text-decoration: none; font-size: 0.95rem; font-weight: 500; opacity: 0.9; color: inherit; }

/* ── Global animations ───────────────────────────────────────────────────── */
@keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
@keyframes scaleIn { from { opacity:0; transform:scale(0.92); } to { opacity:1; transform:scale(1); } }

/* ── Other elements ─────────────────────────────────────────────────────── */
.hero { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; animation: fadeUp 0.7s ease both; }
.hero h1 { font-size: clamp(2rem, 5vw, 3.5rem); font-weight: 800; margin-bottom: 16px; line-height: 1.15; }
.hero p { font-size: 1.15rem; opacity: 0.8; margin-bottom: 32px; max-width: 560px; }
.hero-btns { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; }
.btn { display: inline-block; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 1rem; text-decoration: none; cursor: pointer; transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease; border: 2px solid transparent; }
.btn:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.15); }
.btn-primary { background: #4f6ef7; color: #fff; }
.btn-primary:hover { background: #3a5ae8; }
.btn-outline { background: transparent; border-color: rgba(255,255,255,0.5); color: #fff; }
.btn-outline:hover { background: rgba(255,255,255,0.1); }
.btn-ghost { background: transparent; color: #4f6ef7; border-color: transparent; }
.btn-ghost:hover { background: #eff6ff; }
section h2 { font-size: 2rem; font-weight: 700; margin-bottom: 12px; }
.subtitle { opacity: 0.7; max-width: 600px; margin: 0 auto; }
.section-grid { display: grid; gap: var(--col-gap, 24px); align-items: start; margin-top: 24px; }
.section-grid-2 { grid-template-columns: repeat(2, 1fr); }
.section-grid-3 { grid-template-columns: repeat(3, 1fr); }
.section-grid-4 { grid-template-columns: repeat(4, 1fr); }
.columns-grid { display: flex; gap: 32px; flex-wrap: wrap; justify-content: center; }
.column { flex: 1 1 200px; max-width: 320px; text-align: center; padding: 20px; border-radius: 16px; transition: transform 0.25s ease, box-shadow 0.25s ease; animation: fadeUp 0.6s ease both; }
.column:hover { transform: translateY(-6px); box-shadow: 0 16px 40px rgba(0,0,0,0.1); }
.col-icon { font-size: 2.5rem; margin-bottom: 16px; }
.column h3 { font-size: 1.2rem; font-weight: 700; margin-bottom: 10px; }
.column p { opacity: 0.7; font-size: 0.95rem; }
.card-wrapper { padding: 20px 40px; }
.card { max-width: 360px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08); transition: transform 0.25s ease, box-shadow 0.25s ease; animation: scaleIn 0.5s ease both; }
.card:hover { transform: translateY(-6px); box-shadow: 0 20px 40px rgba(0,0,0,0.14); }
.card-img { width: 100%; display: block; height: 200px; object-fit: cover; }
.card-body { padding: 20px; }
.card-title { font-size: 1.2rem; font-weight: 700; margin-bottom: 8px; color: #1a1a2e; }
.card-text { font-size: 0.9rem; color: #666; line-height: 1.6; margin-bottom: 16px; }
.card-link { color: #4f6ef7; font-weight: 600; text-decoration: none; transition: color 0.15s; }
.card-link:hover { color: #3a5ae8; }
.form-section h2 { font-size: 2rem; font-weight: 700; margin-bottom: 12px; }
.form-subtitle { opacity: 0.6; margin-bottom: 32px; }
.contact-form { max-width: 520px; margin: 0 auto; text-align: left; }
.form-group { margin-bottom: 16px; }
.form-group label { display: block; margin-bottom: 6px; font-size: 0.85rem; font-weight: 600; color: #374151; }
.form-group input, .form-group textarea { width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #d1d5db; font-size: 0.95rem; font-family: inherit; outline: none; }
.form-group input:focus, .form-group textarea:focus { border-color: #4f6ef7; box-shadow: 0 0 0 3px rgba(79,110,247,0.1); }
.contact-form .btn { width: 100%; text-align: center; margin-top: 8px; }
footer .footer-brand { font-weight: 700; font-size: 1.2rem; margin-bottom: 8px; }
.footer-tagline { opacity: 0.6; font-size: 0.9rem; margin-bottom: 16px; }
.footer-links { display: flex; gap: 20px; justify-content: center; flex-wrap: wrap; margin-bottom: 16px; }
.footer-links a { text-decoration: none; opacity: 0.7; font-size: 0.85rem; transition: opacity 0.2s; }
.footer-links a:hover { opacity: 1; }
.copyright { opacity: 0.5; font-size: 0.8rem; }
.video-responsive { position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; max-width: 800px; margin: 0 auto; border-radius: 8px; }
.video-responsive iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
.stats-grid { display: flex; gap: 40px; flex-wrap: wrap; justify-content: center; }
.stat { text-align: center; min-width: 120px; }
.stat-number { font-size: 2.8rem; font-weight: 800; line-height: 1; }
.stat-label { font-size: 0.9rem; opacity: 0.75; margin-top: 8px; }
.testimonial-avatar { width: 72px; height: 72px; border-radius: 50%; margin: 0 auto 16px; display: block; object-fit: cover; }
.testimonial-text { font-size: 1.15rem; font-style: italic; max-width: 560px; margin: 0 auto 20px; line-height: 1.7; }
.testimonial-author strong { display: block; font-weight: 700; }
.testimonial-role { color: #6b7280; font-size: 0.85rem; }
blockquote cite { font-size: 0.9rem; font-style: normal; opacity: 0.6; }

@media (max-width: 768px) {
  .hero h1 { font-size: 2rem; }
  .columns-grid { flex-direction: column; align-items: center; }
  .column { max-width: 100%; }
  .stats-grid { gap: 24px; }
  .nav-hamburger { display: block; }
  .nav-links { display: none !important; }
  .nav-split-left, .nav-split-right { display: none !important; }
  .nav-layout-centered { flex-direction: row; justify-content: space-between; }
  .nav-layout-centered .nav-brand { margin-bottom: 0; }
  .nav-mobile-menu.open { display: block; }
  .section-grid-2, .section-grid-3, .section-grid-4 { grid-template-columns: 1fr; }

  /* Exported navbars block overrides */
  [class*="cm-ham-"], [class*="gf-ham-"], [class*="sh-ham-"], [class*="otg-ham-"] { display: block !important; }
  [class*="cm-links-"], [class*="gf-links-"], [class*="sh-links-"], [class*="otg-links-"], [class*="sh-search-"], [class*="otg-soc-"] { display: none !important; }
  .footer-links { flex-direction: column; align-items: center; gap: 12px; }
  .vl-nav { padding: 16px 20px; }
  .vl-search, .vl-links { display: none !important; }
}

/* ── Presentation Section ─────────────────────────────────────────────────── */
.ps-section { padding: 40px 20px; font-family: Inter, system-ui, -apple-system, sans-serif; }
.ps-container { background: #fff; border-radius: 40px; padding: 60px; max-width: 1200px; margin: 0 auto; box-shadow: 0 4px 24px rgba(0,0,0,0.04); }
.ps-grid { display: grid; grid-template-columns: 7fr 5fr; gap: 80px; align-items: center; }
.ps-cards-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@keyframes psFadeUp { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
.ps-card { background: #fff; border: 1px solid #f3f4f6; border-radius: 24px; padding: 32px; display: flex; flex-direction: column; align-items: center; text-align: center; box-shadow: 0 10px 30px -5px rgba(0,0,0,0.04); animation: psFadeUp 0.5s ease both; transition: transform 0.3s ease, box-shadow 0.3s ease; }
.ps-card:hover { transform: translateY(-5px); box-shadow: 0 16px 40px rgba(0,0,0,0.1); }
.ps-card:nth-child(1) { animation-delay:0.05s; } .ps-card:nth-child(2) { animation-delay:0.15s; }
.ps-card:nth-child(3) { animation-delay:0.25s; } .ps-card:nth-child(4) { animation-delay:0.35s; }
.ps-icon-wrap { width: 64px; height: 64px; border-radius: 16px; display: flex; align-items: center; justify-content: center; margin-bottom: 20px; flex-shrink: 0; }
.ps-card-title { font-size: 1.05rem; font-weight: 700; color: #111827; margin: 0 0 8px; }
.ps-card-desc { font-size: 0.85rem; color: #6b7280; line-height: 1.6; margin: 0; }
.ps-content { display: flex; flex-direction: column; justify-content: space-between; min-height: 400px; }
.ps-heading { font-size: clamp(1.8rem,2.8vw,2.8rem); font-weight: 700; line-height: 1.15; margin: 0 0 20px; }
.ps-desc { color: #6b7280; font-size: 1rem; line-height: 1.7; margin: 0 0 28px; }
.ps-btn { display: inline-flex; align-items: center; gap: 8px; padding: 12px 24px; font-weight: 600; border-radius: 12px; text-decoration: none; font-size: 0.95rem; transition: transform 0.18s ease, box-shadow 0.18s ease; }
.ps-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,0.12); }
.ps-arrow { transition: transform 0.2s ease; }
.ps-btn:hover .ps-arrow { transform: translateX(4px); }
.ps-socials { margin-top: 48px; }
.ps-follow-label { font-size: 0.7rem; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.12em; margin: 0 0 14px; }
.ps-soc-row { display: flex; gap: 12px; }
.ps-soc { width: 40px; height: 40px; border-radius: 50%; border: 1px solid #f3f4f6; display: flex; align-items: center; justify-content: center; color: #9ca3af; text-decoration: none; transition: color 0.2s, border-color 0.2s; }
.ps-soc:hover { color: #4f46e5; border-color: #4f46e5; }
@media (max-width: 900px) {
  .ps-grid { grid-template-columns: 1fr; gap: 40px; }
  .ps-content { min-height: auto; }
}
@media (max-width: 600px) {
  .ps-container { padding: 32px 20px; border-radius: 24px; }
  .ps-cards-grid { gap: 12px; }
  .ps-card { padding: 20px 16px; }
  .ps-heading { font-size: 1.6rem; }
}

/* ── Food Navbar ──────────────────────────────────────────────────────────── */
.fn-nav { font-family: Outfit, system-ui, -apple-system, sans-serif; }
.fn-nav-inner { display: flex; align-items: center; justify-content: space-between; padding: 24px 48px; }
.fn-logo { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.fn-logo-box { width: 42px; height: 42px; border-radius: 10px; display: flex; align-items: center; justify-content: center; border-width: 2px; border-style: solid; flex-shrink: 0; transition: transform 0.2s ease; }
.fn-logo-box:hover { transform: rotate(12deg); }
.fn-brand { font-size: 1.2rem; font-weight: 900; letter-spacing: -0.04em; }
.fn-links { display: flex; gap: 32px; }
.fn-link { text-decoration: none; font-weight: 700; font-size: 0.9rem; color: #6b7280; transition: color 0.2s; }
.fn-link:hover { color: inherit; opacity: 0.75; }
.fn-link-active { color: #e67e22; border-bottom: 2px solid #e67e22; }
.fn-actions { display: flex; gap: 10px; align-items: center; }
.fn-btn { display: inline-flex; align-items: center; gap: 6px; border-radius: 10px; font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: all 0.15s ease; text-decoration: none; white-space: nowrap; }
.fn-btn:hover { transform: translate(-3px,-3px); }
.fn-btn:active { transform: translate(2px,2px); box-shadow: 0 0 0 0 transparent !important; }
.fn-btn-login { padding: 9px 20px; border-width: 2px; border-style: solid; }
.fn-btn-login:hover { opacity: 0.9; }
.fn-btn-signup { padding: 10px 22px; border-width: 2px; border-style: solid; font-weight: 900; }
.fn-hamburger { display: none; padding: 8px 10px; border: none; border-radius: 8px; cursor: pointer; line-height: 0; }
.fn-mobile-menu { display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 100; flex-direction: column; padding: 8px 24px 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
.fn-mobile-menu.open { display: flex; }
.fn-mobile-menu .fn-link { padding: 10px 0; border-bottom: 1px solid #f3f4f6; }
@media (max-width: 768px) {
  .fn-nav-inner { padding: 16px 20px; }
  .fn-links { display: none; }
  .fn-btn-login { padding: 8px 14px; font-size: 0.78rem; }
  .fn-btn-signup { padding: 8px 14px; font-size: 0.78rem; }
  .fn-hamburger { display: flex; }
}

/* ── Food Hero ────────────────────────────────────────────────────────────── */
.fh-section { padding: 24px 48px 64px; font-family: Outfit, system-ui, -apple-system, sans-serif; }
.fh-title-wrap { text-align: center; margin-bottom: 56px; }
.fh-title { font-size: clamp(3rem,10vw,7.5rem); font-weight: 900; letter-spacing: -0.05em; line-height: 0.88; margin: 0; }
.fh-brand { position: relative; display: inline-block; font-style: italic; padding: 0 0.25em; color: #fff; z-index: 1; font-family: Georgia, "Times New Roman", serif; }
.fh-brand::after { content: ''; position: absolute; left: 0; bottom: 10%; width: 100%; height: 58%; background: var(--fh-accent, #e67e22); z-index: -1; transform: rotate(-1.5deg) skewX(-5deg); border-radius: 4px; }
.fh-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 60px; align-items: center; max-width: 1100px; margin: 0 auto; }
.fh-left { text-align: left; }
.fh-subheading { font-family: Georgia, "Times New Roman", serif; font-size: clamp(1.6rem,3vw,2.6rem); line-height: 1.25; margin: 0 0 16px; font-weight: 700; }
.fh-desc { color: #6b7280; font-size: 1rem; font-weight: 500; line-height: 1.65; margin: 0 0 28px; max-width: 420px; }
.fh-cta-wrap { margin-bottom: 24px; }
.fh-cta { display: inline-flex; align-items: center; gap: 14px; padding: 14px 26px; background-color: #ffffff; border-width: 4px; border-style: solid; border-radius: 16px; text-decoration: none; transition: all 0.15s ease; }
.fh-cta:hover { transform: translate(-4px,-4px); box-shadow: 12px 12px 0px 0px #2d3436 !important; }
.fh-cta:active { transform: translate(2px,2px); }
.fh-cta-text { font-weight: 900; font-size: 1.05rem; }
.fh-cta-circle { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border-width: 2px; border-style: solid; flex-shrink: 0; line-height: 0; }
.fh-trust { display: flex; align-items: center; gap: 12px; }
.fh-avatars { display: flex; }
.fh-avatar { width: 34px; height: 34px; border-radius: 50%; border-width: 2px; border-style: solid; margin-left: -10px; object-fit: cover; }
.fh-avatars .fh-avatar:first-child { margin-left: 0; }
.fh-trust-text { font-size: 0.82rem; font-weight: 700; color: #9ca3af; margin: 0; }
.fh-right { position: relative; display: flex; justify-content: center; align-items: center; padding: 20px 0 12px; }
.fh-blob { position: absolute; width: 85%; height: 85%; background: #f3d0bb; filter: blur(50px); border-radius: 50%; z-index: 0; }
.fh-img-wrap { position: relative; z-index: 1; }
.fh-img-card { background-color: #ffffff; padding: 12px; border-radius: 32px; border-width: 4px; border-style: solid; transition: all 0.4s cubic-bezier(0.175,0.885,0.32,1.275); }
.fh-img-card:hover { transform: translate(-4px,-4px) rotate(1deg); }
.fh-img { width: 100%; max-width: 340px; height: auto; border-radius: 24px; display: block; }
.fh-badge { position: absolute; top: -16px; right: -20px; color: #ffffff; padding: 14px 18px; border-radius: 14px; transform: rotate(12deg); border-width: 4px; border-style: solid; z-index: 20; transition: transform 0.2s ease; }
.fh-badge:hover { transform: rotate(12deg) scale(1.1); }
.fh-badge-main { font-weight: 900; font-size: 1.5rem; line-height: 1; margin: 0; }
.fh-badge-sub { font-size: 0.6rem; font-weight: 700; text-transform: uppercase; margin: 3px 0 0; }
@media (max-width: 768px) {
  .fh-section { padding: 24px 20px 48px; }
  .fh-title-wrap { margin-bottom: 36px; }
  .fh-grid { grid-template-columns: 1fr; gap: 40px; }
  .fh-left { text-align: center; order: 2; }
  .fh-right { order: 1; }
  .fh-desc { margin-left: auto; margin-right: auto; }
  .fh-cta-wrap { display: flex; justify-content: center; }
  .fh-trust { justify-content: center; }
  .fh-img { max-width: 260px; }
  .fh-badge { right: -8px; padding: 10px 12px; }
  .fh-badge-main { font-size: 1.1rem; }
}

/* ── Sell Home Steps Section ──────────────────────────────────────────────── */
.sh-section { padding: 96px 48px 80px; font-family: Inter, system-ui, -apple-system, sans-serif; }
.sh-inner { max-width: 1280px; margin: 0 auto; display: grid; grid-template-columns: 5fr 7fr; gap: 80px; align-items: center; }
.sh-left {}
.sh-heading { font-size: clamp(2.5rem,5vw,3.75rem); font-weight: 800; letter-spacing: -0.04em; line-height: 1.1; margin: 0 0 24px; }
.sh-desc { font-size: 1.1rem; color: #64748b; max-width: 380px; line-height: 1.75; margin: 0 0 32px; }
.sh-btn { display: inline-block; padding: 16px 40px; border-radius: 12px; font-weight: 700; font-size: 0.95rem; text-decoration: none; box-shadow: 0 10px 25px rgba(0,0,0,0.15); transition: opacity 0.2s; }
.sh-btn:hover { opacity: 0.85; }
.sh-right { display: flex; flex-direction: column; gap: 20px; }
.sh-stagger { display: grid; grid-template-columns: repeat(12, 1fr); gap: 20px; }
.sh-step { display: flex; flex-direction: row; align-items: center; gap: 24px; }
.sh-step-right { grid-column: 4 / 13; }
.sh-step-left  { grid-column: 1 / 10; }
.sh-img-wrap { width: 60%; aspect-ratio: 4/3; overflow: hidden; border-radius: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.09); border: 1px solid #f1f5f9; flex-shrink: 0; }
.sh-img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.7s ease; }
.sh-img-wrap:hover .sh-img { transform: scale(1.05); }
.sh-step-text { width: 40%; }
.sh-label { font-size: 0.625rem; font-weight: 900; text-transform: uppercase; letter-spacing: 0.2em; margin-bottom: 8px; display: block; }
.sh-step-title { font-size: 1.2rem; font-weight: 700; margin: 0 0 8px; line-height: 1.3; }
.sh-step-desc { color: #64748b; font-size: 0.875rem; line-height: 1.7; margin: 0; }
@media (max-width: 1024px) {
  .sh-inner { grid-template-columns: 1fr; gap: 48px; }
  .sh-section { padding: 64px 24px; }
  .sh-stagger { display: block; }
  .sh-step { flex-direction: column; }
  .sh-step-right, .sh-step-left { grid-column: unset; }
  .sh-img-wrap { width: 100%; }
  .sh-step-text { width: 100%; }
  .sh-right { gap: 40px; }
}

/* ── Moco Navbar ──────────────────────────────────────────────────────────── */
.mn-wrapper { position: relative; font-family: system-ui, -apple-system, sans-serif; }
.mn-nav { display: flex; align-items: center; justify-content: space-between; padding: 24px 48px; position: relative; z-index: 10; }
.mn-logo { font-size: 1.5rem; font-weight: 700; letter-spacing: -0.04em; user-select: none; }
.mn-links { display: flex; align-items: center; gap: 40px; }
.mn-link { font-size: 0.875rem; font-weight: 500; text-decoration: none; color: rgba(255,255,255,0.5); transition: color 0.2s; }
.mn-link:hover { color: #fff; }
.mn-link-active { color: #fff !important; border-bottom: 2px solid #fff; padding-bottom: 4px; }
.mn-login { font-size: 0.875rem; font-weight: 500; color: rgba(255,255,255,0.5); text-decoration: none; transition: color 0.2s; background: none; border: none; cursor: pointer; padding: 0; }
.mn-login:hover { color: var(--mn-accent, #f97316); }
.mn-ham { display: none; background: none; border: none; cursor: pointer; line-height: 0; color: var(--mn-color, #fff); }
.mn-mobile-menu { position: absolute; top: 100%; left: 0; right: 0; z-index: 100; background-color: var(--mn-bg, #0d0d1a); display: none; flex-direction: column; align-items: center; padding: 40px 24px 48px; gap: 28px; border-top: 1px solid rgba(255,255,255,0.08); box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
.mn-mobile-menu.open { display: flex; }
.mn-mobile-link { font-size: 1.25rem; font-weight: 500; color: var(--mn-color, #fff); text-decoration: none; transition: color 0.2s; }
.mn-mobile-link:hover { color: var(--mn-accent, #f97316); }
.mn-mobile-btn { background-color: var(--mn-accent, #f97316); color: #fff; border: none; border-radius: 999px; padding: 12px 32px; font-size: 1rem; font-weight: 600; cursor: pointer; margin-top: 8px; }
@media (max-width: 768px) {
  .mn-nav { padding: 20px 24px; }
  .mn-links, .mn-login { display: none !important; }
  .mn-ham { display: flex; align-items: center; }
}

/* ── Moco Hero ────────────────────────────────────────────────────────────── */
.mh-section { padding: 20px 48px 80px; position: relative; overflow: hidden; font-family: system-ui, -apple-system, sans-serif; }
.mh-blob-1 { position: absolute; top: -10%; left: -10%; width: 50%; height: 50%; filter: blur(120px); border-radius: 50%; pointer-events: none; z-index: 0; }
.mh-blob-2 { position: absolute; bottom: -10%; right: -10%; width: 50%; height: 50%; background: rgba(30,64,175,0.18); filter: blur(120px); border-radius: 50%; pointer-events: none; z-index: 0; }
.mh-dots { position: absolute; top: 70px; left: 14px; display: grid; grid-template-columns: repeat(4,1fr); gap: 8px; opacity: 0.2; pointer-events: none; z-index: 0; }
.mh-dot { width: 4px; height: 4px; background: #fff; border-radius: 50%; }
.mh-inner { position: relative; z-index: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 64px; align-items: center; max-width: 1200px; margin: 0 auto; }
.mh-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.mh-card { border-radius: 16px; overflow: hidden; transition: transform 0.3s ease; display: flex; flex-direction: column; justify-content: space-between; height: 245px; }
.mh-card:hover { transform: translateY(-8px); }
.mh-card-cream { background: #fdf6e9; padding: 22px 18px; }
.mh-card-img { position: relative; }
.mh-card-img .mh-card-bg-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.mh-card-overlay { position: absolute; inset: 0; background: linear-gradient(to top, rgba(76,29,149,0.9) 0%, rgba(59,130,246,0.35) 100%); }
.mh-card-img-title { position: absolute; bottom: 0; left: 0; right: 0; padding: 18px; color: #fff; font-size: 0.9rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; margin: 0; }
.mh-card-blue { background: #e0f2fe; padding: 18px; }
.mh-card-img-thumb { border-radius: 8px; overflow: hidden; flex: 1; margin-bottom: 10px; min-height: 0; }
.mh-card-accent { padding: 22px 18px; }
.mh-card-icons { display: flex; gap: 8px; }
.mh-icon-circle { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.mh-icon-orange { background: #fed7aa; }
.mh-icon-orange-faint { background: rgba(254,215,170,0.4); }
.mh-card-title { font-size: 0.92rem; font-weight: 700; line-height: 1.3; margin: 0; }
.mh-title-dark { color: #2d2d2d; margin-bottom: 4px; }
.mh-title-navy { color: #0c4a6e; margin-bottom: 5px; }
.mh-card-quote { color: #9ca3af; font-size: 0.65rem; font-style: italic; line-height: 1.5; margin: 0; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.mh-author-row { display: flex; align-items: center; gap: 5px; }
.mh-author-dot { width: 18px; height: 18px; border-radius: 50%; background: #cbd5e1; flex-shrink: 0; }
.mh-author-name { font-size: 0.62rem; color: #164e63; }
.mh-progress-bg { width: 100%; height: 5px; background: rgba(255,255,255,0.25); border-radius: 3px; overflow: hidden; }
.mh-progress-fill { width: 67%; height: 100%; background: #fff; }
.mh-hero-text { display: flex; flex-direction: column; gap: 24px; }
.mh-heading { font-size: clamp(2.8rem,4.2vw,4rem); font-weight: 700; line-height: 1.15; letter-spacing: -0.03em; margin: 0 0 20px; }
.mh-highlight { position: relative; display: inline-block; }
.mh-wave { position: absolute; bottom: -14px; left: 0; width: 100%; height: 18px; }
.mh-desc { color: #9ca3af; font-size: 1.05rem; line-height: 1.75; margin: 0; max-width: 480px; }
.mh-search-wrap { position: relative; max-width: 420px; }
.mh-search-icon { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: #6b7280; pointer-events: none; }
.mh-search { width: 100%; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 999px; padding: 14px 20px 14px 48px; color: #fff; font-size: 0.95rem; outline: none; transition: all 0.2s; box-sizing: border-box; }
.mh-search:focus { background: rgba(255,255,255,0.1); border-color: rgba(249,115,22,0.5); box-shadow: 0 0 0 3px rgba(249,115,22,0.18); }
.mh-search::placeholder { color: #6b7280; }
@media (max-width: 900px) {
  .mh-inner { grid-template-columns: 1fr; gap: 48px; }
  .mh-cards { order: 2; }
  .mh-hero-text { order: 1; }
  .mh-section { padding: 20px 24px 60px; }
  .mh-card { height: 180px; }
  .mh-heading { font-size: 2.4rem; }
}
@media (max-width: 480px) {
  .mh-card { height: 150px; }
  .mh-card-title { font-size: 0.78rem; }
  .mh-heading { font-size: 2rem; }
}

/* ── Puzzle Navbar ────────────────────────────────────────────────────────── */
.pzl-nav { position: relative; font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif; }
.pzl-nav-inner { display: flex; align-items: center; justify-content: space-between; padding: 20px 32px; }
.pzl-logo { display: flex; align-items: center; gap: 8px; }
.pzl-logo span { font-size: 1.5rem; font-weight: 800; letter-spacing: -0.04em; }
.pzl-nav-links { display: flex; align-items: center; gap: 32px; }
.pzl-nav-links a { text-decoration: none; font-size: 0.875rem; font-weight: 600; color: #64748b; transition: color 0.2s; }
.pzl-nav-links a:hover, .pzl-nav-links a.pzl-active { color: inherit; }
.pzl-nav-auth { display: flex; align-items: center; gap: 12px; }
.pzl-btn-reg { padding: 8px 20px; font-size: 0.875rem; font-weight: 700; border: 1.5px solid; border-radius: 8px; background: transparent; cursor: pointer; }
.pzl-btn-login { padding: 8px 20px; font-size: 0.875rem; font-weight: 700; color: #fff; border: none; border-radius: 8px; cursor: pointer; }
.pzl-hamburger { display: none; padding: 8px 10px; border: none; border-radius: 8px; cursor: pointer; color: #fff; line-height: 0; }
.pzl-mobile-menu { display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 100; padding: 8px 20px 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
.pzl-mobile-menu.open { display: block; }
.pzl-mobile-auth { display: flex; gap: 8px; margin-top: 12px; }
.pzl-mobile-auth .pzl-btn-reg, .pzl-mobile-auth .pzl-btn-login { flex: 1; text-align: center; }
@media (max-width: 768px) {
  .pzl-nav-inner { padding: 16px 20px; }
  .pzl-nav-links, .pzl-nav-auth { display: none !important; }
  .pzl-hamburger { display: flex; }
}

/* ── Puzzle Hero ──────────────────────────────────────────────────────────── */
.pzl-hero { position: relative; min-height: 80vh; display: flex; align-items: center; justify-content: center; text-align: center; padding: 60px 40px; overflow: hidden; font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif; }
.pzl-cluster { position: absolute; display: grid; pointer-events: none; }
.pzl-cluster-left { left: -20px; top: 50%; transform: translateY(-50%); grid-template-columns: repeat(2, 120px); }
.pzl-cluster-right { right: -20px; bottom: -20px; grid-template-columns: repeat(3, 120px); }
.pzl-piece { width: 120px; height: 120px; }
.pzl-empty { width: 120px; height: 120px; }
@keyframes pzlFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
.pzl-piece { animation: pzlFloat 4s ease-in-out infinite; }
.pzl-delayed { animation-duration: 5s; animation-delay: 1s; }
.pzl-hero-content { position: relative; z-index: 2; max-width: 600px; }
.pzl-display-word { font-size: clamp(5rem,15vw,12rem); font-weight: 900; line-height: 1; letter-spacing: -0.05em; margin-bottom: 16px; user-select: none; }
.pzl-heading { font-size: 1.8rem; font-weight: 700; line-height: 1.3; max-width: 400px; margin: 0 auto 16px; }
.pzl-desc { color: #94a3b8; font-size: 0.95rem; line-height: 1.7; max-width: 380px; margin: 0 auto 32px; }
.pzl-cta-wrap { position: relative; display: inline-block; }
.pzl-cta { display: inline-block; padding: 14px 40px; color: #fff; font-weight: 700; font-size: 1rem; border-radius: 12px; text-decoration: none; transition: transform 0.15s; }
.pzl-cta:hover { transform: scale(1.05); }
.pzl-arrow { position: absolute; left: -48px; top: 40px; width: 64px; height: 64px; color: #94a3b8; opacity: 0.6; }
@media (max-width: 768px) {
  .pzl-hero { min-height: auto; padding: 60px 24px 80px; }
  .pzl-cluster { display: none; }
  .pzl-display-word { font-size: 5rem; }
  .pzl-heading { font-size: 1.4rem; }
  .pzl-arrow { display: none; }
}

/* ── Trend Navbar ─────────────────────────────────────────────────────────── */
.trend-nav { position: relative; font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif; }
.trend-nav-inner { display: flex; align-items: center; justify-content: space-between; padding: 16px 48px; }
.trend-logo { display: flex; align-items: center; gap: 8px; font-weight: 900; font-size: 1.4rem; letter-spacing: -0.04em; text-decoration: none; }
.trend-nav-links { display: flex; align-items: center; gap: 28px; }
.trend-nav-links a { text-decoration: none; font-size: 0.875rem; font-weight: 600; transition: color 0.2s; }
.trend-nav-links a:hover { opacity: 0.75; }
.trend-nav-right { display: flex; align-items: center; gap: 10px; }
.trend-search-pill { display: flex; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 999px; padding: 6px 16px; }
.trend-search-input { border: none; outline: none; background: transparent; font-size: 0.83rem; color: #334155; font-weight: 500; width: 110px; }
.trend-menu-btn { padding: 8px 10px; border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #fff; line-height: 0; }
.trend-mobile-menu { display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 100; padding: 8px 20px 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.1); }
.trend-mobile-menu.open { display: block; }
.trend-mobile-menu a:last-child { border-bottom: none; }
@media (max-width: 768px) {
  .trend-nav-inner { padding: 14px 20px; }
  .trend-nav-links { display: none !important; }
  .trend-search-pill { display: none !important; }
}

/* ── Trend Hero ───────────────────────────────────────────────────────────── */
.trend-hero { position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 80px 48px; font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif; }
.trend-blob { position: absolute; border-radius: 50%; pointer-events: none; }
.trend-blob-tr { top: -60px; right: -60px; width: 300px; height: 300px; opacity: 0.04; }
.trend-blob-bl { bottom: -80px; left: -40px; width: 350px; height: 350px; opacity: 0.03; }
.trend-hero-left { flex: 1 1 0; max-width: 320px; display: flex; flex-direction: column; gap: 20px; position: relative; z-index: 1; }
.trend-hero-heading { font-size: 4rem; font-weight: 900; line-height: 1.1; letter-spacing: -0.03em; margin: 0; }
.trend-hero-highlight { position: relative; display: inline-block; padding: 0 6px; border: 2.5px solid currentColor; border-radius: 4px; }
.trend-hero-desc { color: #64748b; font-size: 1rem; max-width: 280px; line-height: 1.65; margin: 0; }
.trend-hero-cta { display: inline-flex; align-items: center; gap: 8px; color: #fff; border: none; border-radius: 999px; padding: 13px 28px; font-weight: 700; font-size: 0.95rem; cursor: pointer; text-decoration: none; width: fit-content; }
.trend-hero-social { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
.trend-hero-avatars { display: flex; }
.trend-avatar { width: 34px; height: 34px; border-radius: 50%; border: 2px solid #fff; object-fit: cover; flex-shrink: 0; }
.trend-avatar + .trend-avatar, .trend-avatar-count { margin-left: -9px; }
.trend-avatar-count { width: 34px; height: 34px; border-radius: 50%; border: 2px solid #fff; background: #f1f5f9; display: flex; align-items: center; justify-content: center; font-size: 0.58rem; font-weight: 800; color: #94a3b8; flex-shrink: 0; }
.trend-hero-rating { display: flex; align-items: center; gap: 5px; }
.trend-star { color: #f59e0b; font-size: 1.1rem; line-height: 1; }
.trend-rating-num { font-weight: 800; font-size: 0.88rem; }
.trend-rating-sub { font-size: 0.82rem; color: #94a3b8; }
.trend-hero-center { flex: 1 1 0; display: flex; align-items: center; justify-content: center; position: relative; min-height: 360px; }
.trend-splash { position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%); width: 130%; height: 130%; pointer-events: none; }
.trend-product-img { position: relative; z-index: 1; width: 210px; height: auto; object-fit: contain; border-radius: 20px; filter: drop-shadow(0 20px 30px rgba(0,0,0,0.14)); }
@keyframes trendFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-12px)} }
@keyframes trendSpin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
.trend-float { animation: trendFloat 6s ease-in-out infinite; }
.trend-hero-right { flex: 0 0 200px; display: flex; flex-direction: column; gap: 20px; position: relative; z-index: 1; }
.trend-feature { display: flex; flex-direction: column; }
.trend-feature h4 { font-weight: 800; font-size: 0.95rem; margin: 0 0 3px; }
.trend-feature p { font-size: 0.8rem; color: #94a3b8; margin: 0; line-height: 1.5; }
.trend-feature-accent { border-radius: 14px; padding: 14px 16px; color: #fff; }
.trend-feature-accent h4 { color: #fff; }
.trend-feature-accent p { color: rgba(255,255,255,0.82); }
.trend-video-circle { position: relative; width: 96px; height: 96px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 8px; }
.trend-spin-text { position: absolute; width: 100%; height: 100%; animation: trendSpin 16s linear infinite; }
.trend-play-btn { width: 34px; height: 34px; border-radius: 50%; color: #fff; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; position: relative; z-index: 1; text-decoration: none; line-height: 0; transition: transform 0.2s ease, box-shadow 0.2s ease; }
.trend-play-btn:hover { transform: scale(1.12); box-shadow: 0 6px 18px rgba(0,0,0,0.25); }
.trend-cta { transition: transform 0.18s ease, box-shadow 0.18s ease; }
.trend-cta:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(0,0,0,0.18); }
.trend-feature { transition: transform 0.2s ease; }
.trend-feature:hover { transform: translateY(-3px); }
@media (max-width: 768px) {
  .trend-hero { flex-direction: column; padding: 40px 20px 50px; gap: 40px; }
  .trend-hero-left { max-width: 100%; }
  .trend-hero-heading { font-size: 2.6rem; }
  .trend-hero-center { min-height: 220px; }
  .trend-product-img { width: 150px; }
  .trend-hero-right { flex: none; width: 100%; flex-direction: row; flex-wrap: wrap; gap: 12px; }
  .trend-feature { flex: 1 1 140px; }
  .trend-video-circle { margin-top: 0; }
}

/* ── Agensea Navbar ───────────────────────────────────────────────────────── */
.agn-links { display: flex; gap: 2.5rem; }
.agn-link { text-decoration: none; color: #52525b; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; transition: color 0.2s; }
.agn-link:hover { color: #000; }
.agn-cta:hover { opacity: 0.8 !important; }
#agn-mob.agn-open { display: flex !important; }
@media (max-width: 768px) {
  .agn-links { display: none; }
  .agn-ham { display: block !important; }
}

/* ── Agensea Hero ─────────────────────────────────────────────────────────── */
@keyframes agh-rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.agh-section { box-sizing: border-box; }
.agh-row { display: flex; flex-direction: row; align-items: center; gap: 2rem; margin-bottom: 3rem; }
.agh-h1 { font-size: clamp(3.5rem, 7vw, 8rem); font-weight: 900; letter-spacing: -0.04em; line-height: 0.92; margin: 0; }
.agh-cap { border-radius: 9999px; overflow: hidden; background: #f4f4f5; flex-shrink: 0; }
.agh-cap-sm  { width: 220px; height: 110px; }
.agh-cap-flex { flex: 1; height: 110px; }
.agh-cap-lg  { width: 52%; height: 110px; }
.agh-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.7s ease; display: block; }
.agh-cap:hover .agh-img { transform: scale(1.1); }
.agh-badge { position: absolute; left: 34%; bottom: -58px; z-index: 20; }
.agh-badge-mobile { display: none; justify-content: center; margin-top: 1rem; }
.agh-badge-wrap { position: relative; width: 120px; height: 120px; display: flex; justify-content: center; align-items: center; }
.agh-badge-ring { width: 100%; height: 100%; position: absolute; animation: agh-rotate 12s linear infinite; }
.agh-badge-btn { position: absolute; width: 44px; height: 44px; border-radius: 50%; display: flex; justify-content: center; align-items: center; color: #fff; transition: opacity 0.2s; }
.agh-badge-btn:hover { opacity: 0.85; }
@media (max-width: 768px) {
  .agh-section { padding: 4rem 1.5rem 3rem !important; }
  .agh-row { flex-direction: column; align-items: flex-start; gap: 0.8rem; margin-bottom: 1.5rem; }
  .agh-h1 { font-size: clamp(2.2rem, 9vw, 4rem); }
  .agh-cap-sm  { width: 140px; height: 70px; }
  .agh-cap-flex { width: 100%; height: 80px; flex: none; }
  .agh-cap-lg  { width: 100%; height: 80px; }
  .agh-badge { display: none; }
  .agh-badge-mobile { display: flex; }
}

/* ── Perks Section ────────────────────────────────────────────────────────── */
.pk-section { padding: 32px; font-family: Inter, system-ui, -apple-system, sans-serif; box-sizing: border-box; }
.pk-card { max-width: 1280px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06); border: 1px solid #f3f4f6; position: relative; }
.pk-leaf { position: absolute; top: 16px; right: 16px; width: 80px; height: 80px; opacity: 0.08; transform: rotate(15deg); pointer-events: none; }
.pk-leaf svg { width: 100%; height: 100%; }
.pk-inner { display: flex; flex-direction: row; }
.pk-left { flex: 1; padding: 28px; }
.pk-img-wrap { position: relative; border-radius: 16px; overflow: hidden; height: 100%; min-height: 440px; }
.pk-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.6s ease; }
.pk-img-wrap:hover .pk-img { transform: scale(1.04); }
.pk-right { flex: 1; padding: 56px; display: flex; flex-direction: column; justify-content: center; }
.pk-heading { font-size: 2.8rem; font-weight: 700; margin: 0 0 2.5rem; line-height: 1.15; }
.pk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
.pk-item { display: flex; flex-direction: column; gap: 10px; }
.pk-badge { display: inline-block; align-self: flex-start; padding: 3px 12px; border-radius: 9999px; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; }
.pk-title { font-size: 1rem; font-weight: 700; margin: 0; line-height: 1.4; }
.pk-desc { font-size: 0.875rem; color: #6b7280; line-height: 1.65; margin: 0; }
@media (max-width: 768px) {
  .pk-section { padding: 16px; }
  .pk-inner { flex-direction: column; }
  .pk-left { padding: 16px; }
  .pk-img-wrap { min-height: 220px; height: 220px; }
  .pk-right { padding: 20px 20px 28px; }
  .pk-heading { font-size: 2rem; margin-bottom: 1.75rem; }
  .pk-grid { grid-template-columns: 1fr; gap: 28px; }
}

/* ── Trusted Brands Section ──────────────────────────────────────────────── */
@keyframes tbFloat { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-15px)} }
@keyframes tbPulse { 0%,100%{box-shadow:0 0 30px rgba(251,191,36,0.2)} 50%{box-shadow:0 0 60px rgba(251,191,36,0.4)} }
.tb-section { position:relative; min-height:80vh; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:80px 16px 128px; max-width:1280px; margin:0 auto; text-align:center; font-family:Inter,system-ui,sans-serif; overflow:hidden; }
.tb-glow { position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:100%; max-width:900px; aspect-ratio:1; background:rgba(37,99,235,0.05); filter:blur(120px); border-radius:50%; pointer-events:none; }
.tb-badge { display:inline-flex; align-items:center; padding:6px 16px; margin-bottom:32px; border-radius:9999px; border:1px solid #222; background:rgba(17,17,17,0.5); backdrop-filter:blur(8px); z-index:10; }
.tb-badge span { font-size:10px; font-weight:700; letter-spacing:0.2em; text-transform:uppercase; color:#9ca3af; }
.tb-heading { font-size:clamp(2.5rem,5vw,4.5rem); font-weight:700; letter-spacing:-0.02em; margin:0 0 24px; background:linear-gradient(to bottom,#ffffff,#6b7280); -webkit-background-clip:text; -webkit-text-fill-color:transparent; background-clip:text; z-index:10; line-height:1.1; }
.tb-desc { max-width:640px; color:#9ca3af; font-size:1.125rem; line-height:1.6; margin:0 0 64px; z-index:10; }
.tb-map { position:relative; width:100%; max-width:900px; aspect-ratio:16/9; display:flex; align-items:center; justify-content:center; }
.tb-svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; opacity:0.2; }
.tb-center { position:relative; z-index:30; width:120px; height:120px; border-radius:50%; background:linear-gradient(135deg,#1f1f1f,#000); border:1px solid #333; display:flex; align-items:center; justify-content:center; box-shadow:0 25px 50px rgba(0,0,0,0.5); }
.tb-center-ring { position:absolute; inset:0; border-radius:50%; border:1px solid rgba(251,191,36,0.2); animation:tbPulse 3s ease-in-out infinite; }
.tb-center-core { width:80px; height:80px; border-radius:50%; display:flex; align-items:center; justify-content:center; animation:tbPulse 3s ease-in-out infinite; }
.tb-center-core i { color:#000; font-size:1.8rem; }
.tb-float { animation:tbFloat 5s ease-in-out infinite; }
.tb-node { position:absolute; }
.tb-node-inner { width:60px; height:60px; border-radius:50%; background:rgba(17,17,17,0.8); border:1px solid #222; backdrop-filter:blur(12px); display:flex; align-items:center; justify-content:center; box-shadow:0 8px 32px rgba(0,0,0,0.3); transition:border-color 0.3s; }
.tb-node-inner:hover { border-color:#555; }
.tb-node-inner i { font-size:1.5rem; }
.tb-node-lg { width:72px; height:72px; }
.tb-n1 { top:15%; left:25%; }
.tb-n2 { top:15%; right:25%; }
.tb-n3 { bottom:15%; left:25%; }
.tb-n4 { bottom:15%; right:25%; }
.tb-n5 { top:50%; left:5%; transform:translateY(-50%); }
.tb-n6 { top:50%; right:5%; transform:translateY(-50%); }
.tb-cta { margin-top:48px; z-index:10; }
.tb-btn { display:inline-flex; align-items:center; gap:12px; padding:16px 40px; background:#2563eb; color:#fff; border-radius:9999px; font-weight:700; font-size:1.1rem; text-decoration:none; box-shadow:0 10px 40px rgba(37,99,235,0.3); transition:all 0.3s; }
.tb-btn:hover { background:#3b82f6; box-shadow:0 15px 50px rgba(37,99,235,0.5); transform:scale(1.02); }
@media (max-width:640px) {
  .tb-section { min-height:auto; padding:48px 16px 64px; }
  .tb-heading { font-size:clamp(1.8rem,8vw,2.5rem); margin:0 0 16px; }
  .tb-desc { font-size:0.95rem; margin:0 0 32px; padding:0 8px; }
  .tb-map { aspect-ratio:1/1; max-width:320px; }
  .tb-center { width:80px; height:80px; }
  .tb-center-core { width:56px; height:56px; }
  .tb-center-core i { font-size:1.3rem; }
  .tb-node-inner { width:44px; height:44px; }
  .tb-node-inner i { font-size:1rem; }
  .tb-node-lg { width:48px; height:48px; }
  .tb-n1 { top:8%; left:15%; }
  .tb-n2 { top:8%; right:15%; }
  .tb-n3 { bottom:8%; left:15%; }
  .tb-n4 { bottom:8%; right:15%; }
  .tb-n5 { left:2%; }
  .tb-n6 { right:2%; }
  .tb-cta { margin-top:32px; }
  .tb-btn { padding:12px 28px; font-size:0.95rem; gap:8px; }
  .tb-badge { margin-bottom:20px; padding:5px 12px; }
}

/* ── Skyline Hero Section ────────────────────────────────────────────────── */
.sl-hero { position:relative; font-family:'Plus Jakarta Sans',system-ui,sans-serif; overflow:hidden; padding:0; }
.sl-grid-lines { position:absolute; inset:0; pointer-events:none; z-index:1; }
.sl-grid-v { position:absolute; left:50%; top:0; bottom:0; width:1px; background:rgba(0,0,0,0.07); }
.sl-grid-h { position:absolute; top:50%; left:0; right:0; height:1px; background:rgba(0,0,0,0.07); }
.sl-inner { max-width:1440px; margin:0 auto; padding:48px 48px 64px; display:grid; grid-template-columns:1.2fr 0.8fr 1fr; gap:32px; position:relative; z-index:10; min-height:85vh; align-items:stretch; }
.sl-left { display:flex; flex-direction:column; justify-content:space-between; min-width:0; }
.sl-h1 { font-size:clamp(3.5rem,8vw,7.5rem); font-weight:600; line-height:0.88; margin:0 0 48px; }
.sl-h1-italic { font-family:'Playfair Display',Georgia,serif; font-style:italic; font-weight:500; display:block; }
.sl-cta { display:inline-flex; align-items:center; gap:12px; padding:14px 32px; border-radius:9999px; font-weight:700; font-size:0.95rem; text-decoration:none; cursor:pointer; border:none; transition:all 0.2s; color:#fff; }
.sl-cta:hover { filter:brightness(0.9); box-shadow:0 12px 32px rgba(0,0,0,0.15); }
.sl-desc { max-width:360px; line-height:1.7; font-size:1.05rem; font-weight:500; margin-top:48px; }
.sl-desc-text { color:#6b7280; margin:0 0 32px; }
.sl-avatars { display:flex; }
.sl-avatar { width:52px; height:52px; border-radius:50%; object-fit:cover; margin-left:-12px; border:4px solid; }
.sl-avatar:first-child { margin-left:0; }
.sl-center { display:flex; align-items:center; justify-content:center; position:relative; min-width:0; }
.sl-oval-wrap { position:relative; width:100%; max-width:400px; margin:0 auto; }
.sl-oval { width:100%; aspect-ratio:10/14; border-radius:999px; overflow:hidden; border:4px solid #fff; box-shadow:0 40px 80px -20px rgba(0,0,0,0.15); position:relative; background-color:#ede4dc; min-height:300px; }
.sl-oval img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; display:block; transition:transform 1.2s cubic-bezier(0.2,1,0.3,1); }
.sl-oval:hover img { transform:scale(1.05); }
.sl-oval-btn { position:absolute; bottom:14%; right:-10%; width:72px; height:72px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:28px; cursor:pointer; transition:all 0.3s; z-index:30; border:6px solid; }
.sl-oval-btn:hover { transform:scale(1.1) rotate(15deg); }
.sl-right { display:flex; flex-direction:column; justify-content:space-between; align-items:flex-end; text-align:right; min-width:0; }
.sl-testimonial { max-width:280px; }
.sl-stars { display:flex; justify-content:flex-end; gap:3px; margin-bottom:16px; font-size:0.9rem; }
.sl-t-header { display:flex; align-items:center; justify-content:flex-end; gap:12px; margin-bottom:16px; }
.sl-t-name { font-weight:700; font-size:1rem; white-space:nowrap; }
.sl-t-avatar { width:48px; height:48px; border-radius:50%; object-fit:cover; border:2px solid #fff; box-shadow:0 2px 8px rgba(0,0,0,0.1); flex-shrink:0; }
.sl-t-text { color:#6b7280; font-weight:500; line-height:1.6; font-size:0.875rem; word-wrap:break-word; overflow-wrap:break-word; }
.sl-stats-wrap { width:100%; }
.sl-stats { display:flex; justify-content:flex-end; gap:48px; margin-bottom:48px; }
.sl-stat-val { font-size:clamp(2rem,4vw,3rem); font-weight:700; margin:0 0 4px; line-height:1; }
.sl-stat-lab { font-size:10px; text-transform:uppercase; letter-spacing:0.3em; color:#9ca3af; font-weight:700; margin:0; }
.sl-actions { display:flex; align-items:center; justify-content:flex-end; gap:40px; }
.sl-qr-btn { width:72px; height:72px; background:#000; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; font-size:1.6rem; box-shadow:0 20px 40px rgba(0,0,0,0.2); cursor:pointer; transition:transform 0.2s; outline:12px solid #fff; flex-shrink:0; }
.sl-qr-btn:hover { transform:scale(1.05); }
@media (max-width:768px) {
  .sl-inner { grid-template-columns:1fr; gap:40px; min-height:auto; padding:28px 20px 40px; }
  .sl-grid-lines { display:none; }
  .sl-right { align-items:flex-start; text-align:left; }
  .sl-testimonial { max-width:100%; }
  .sl-stars { justify-content:flex-start; }
  .sl-t-header { justify-content:flex-start; }
  .sl-stats { justify-content:flex-start; }
  .sl-actions { justify-content:flex-start; }
  .sl-oval-wrap { max-width:240px; margin:0 auto; }
  .sl-oval { min-height:260px; }
  .sl-oval-btn { width:48px; height:48px; font-size:18px; right:-5%; }
  .sl-h1 { font-size:clamp(2.5rem,10vw,3.5rem); margin-bottom:20px; white-space:normal; }
  .sl-desc { margin-top:24px; }
}

/* ── Classic-Minimal / Glass-Floating / Shop / Otaga navbar responsive ────── */
@media (max-width: 768px) {
  [class*="cm-links-"]  { display: none !important; }
  [class*="cm-cta-"]    { display: none !important; }
  [class*="cm-ham-"]    { display: block !important; }
  [class*="gf-links-"]  { display: none !important; }
  [class*="gf-ham-"]    { display: block !important; }
  [class*="sh-links-"]  { display: none !important; }
  [class*="sh-search-"] { display: none !important; }
  [class*="sh-ham-"]    { display: block !important; }
  [class*="otg-links-"] { display: none !important; }
  [class*="otg-soc-"]   { display: none !important; }
  [class*="otg-ham-"]   { display: block !important; }
}

/* ── Winzy Navbar ────────────────────────────────────────────────────── */
.wz-nav { position:relative; z-index:50; padding:24px; display:flex; align-items:center; justify-content:space-between; font-family:'Inter',sans-serif; transition:all 0.3s; }
@media (min-width:768px) { .wz-nav { padding:24px 48px; } }
.wz-brand { display:flex; align-items:center; gap:8px; cursor:pointer; }
.wz-brand-icon { width:32px; height:32px; background:#ef4444; border-radius:8px; display:flex; align-items:center; justify-content:center; transform:rotate(12deg); }
.wz-brand-text { font-size:24px; font-weight:700; letter-spacing:-0.05em; margin:0; line-height:1; }
.wz-links { display:none; }
@media (min-width:1024px) { .wz-links { display:flex; align-items:center; gap:32px; font-size:14px; font-weight:500; color:#d1d5db; } }
.wz-nav-item { cursor:pointer; text-decoration:none; color:inherit; transition:color 0.2s; }
.wz-nav-item:hover { color:#ffffff; }
.wz-btn { display:none; background:#ef4444; color:#fff; border:none; padding:10px 24px; border-radius:9999px; font-weight:600; cursor:pointer; transition:transform 0.2s,background 0.2s; box-shadow:0 10px 15px -3px rgba(239,68,68,0.2); }
@media (min-width:1024px) { .wz-btn { display:block; } }
.wz-btn:hover { background:#dc2626; transform:scale(0.95); }
.wz-ham { display:flex; background:none; border:none; cursor:pointer; color:inherit; padding:0; align-items:center; justify-content:center; }
@media (min-width:1024px) { .wz-ham { display:none; } }
.wz-mobile-menu { display: none; position: absolute; top: 100%; left: 0; right: 0; border-top: 1px solid rgba(255,255,255,0.1); padding: 16px 0; z-index: 100; box-shadow: 0 20px 40px rgba(0,0,0,0.4); }
.wz-mobile-menu.open { display: flex; flex-direction: column; }
.wz-mobile-link { display: block; padding: 14px 24px; font-size: 16px; font-weight: 500; color: #d1d5db; text-decoration: none; transition: all 0.2s; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer; }
.wz-mobile-link:hover { color: #fff; background: rgba(255,255,255,0.05); padding-left: 32px; }
.wz-mobile-btn { display: block; margin: 16px 24px 8px; background: #ef4444; color: #fff; border: none; padding: 12px 24px; border-radius: 9999px; font-weight: 600; cursor: pointer; font-size: 15px; text-align: center; }

/* ── Winzy Hero ──────────────────────────────────────────────────────── */
.wz-hero { position:relative; min-height:100vh; overflow:hidden; font-family:'Inter',sans-serif; display:flex; flex-direction:column; justify-content:space-between; padding-top:120px; padding-bottom:80px; }
.wz-bg { position:absolute; inset:0; z-index:0; }
.wz-bg img { width:100%; height:100%; object-fit:cover; opacity:0.6; filter:brightness(0.75); transform:scale(1.05); }
.wz-bg-grad { position:absolute; inset:0; background:linear-gradient(to bottom,rgba(0,0,0,0.6),transparent,rgba(0,0,0,0.8)); }
.wz-container { position:relative; z-index:10; padding:0 24px; max-width:1400px; margin:0 auto; width:100%; display:flex; flex-direction:column; flex:1; justify-content:center; }
@media (min-width:768px) { .wz-container { padding:0 48px; } }
.wz-grid { display:grid; grid-template-columns:1fr; gap:48px; align-items:center; margin-bottom:48px; }
@media (min-width:1024px) { .wz-grid { grid-template-columns:7fr 5fr; } }
.wz-left { display:flex; flex-direction:column; gap:32px; }
.wz-h1 { font-size:clamp(3rem,5vw,4.5rem); font-weight:700; line-height:1.1; max-width:600px; margin:0; }
.wz-desc { font-size:1.125rem; color:#d1d5db; max-width:450px; line-height:1.6; margin:0; }
.wz-left-btn { background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); padding:16px 32px; border-radius:9999px; display:inline-flex; align-items:center; gap:12px; font-weight:600; color:#fff; cursor:pointer; transition:all 0.3s; backdrop-filter:blur(8px); width:max-content; }
.wz-left-btn:hover { background:rgba(255,255,255,0.2); }
.wz-btn-icon { background:rgba(255,255,255,0.1); padding:6px; border-radius:50%; display:flex; transition:all 0.3s; }
.wz-left-btn:hover .wz-btn-icon { background:#fff; color:#000; }
.wz-right { display:flex; justify-content:center; }
@media (min-width:1024px) { .wz-right { justify-content:flex-end; } }
.wz-card { width:100%; max-width:380px; background:rgba(0,0,0,0.4); backdrop-filter:blur(12px); border:1px solid rgba(255,255,255,0.1); padding:16px; border-radius:32px; box-shadow:0 25px 50px -12px rgba(0,0,0,0.5); }
.wz-card-img-wrap { position:relative; aspect-ratio:4/3; border-radius:16px; overflow:hidden; margin-bottom:24px; }
.wz-card-img { width:100%; height:100%; object-fit:cover; transition:transform 0.7s; }
.wz-card:hover .wz-card-img { transform:scale(1.1); }
.wz-card-img-grad { position:absolute; inset:0; background:linear-gradient(to top,rgba(0,0,0,0.4),transparent); }
.wz-card-progress { display:flex; justify-content:space-between; align-items:center; margin-bottom:24px; padding:0 8px; }
.wz-card-step { font-size:0.875rem; font-weight:500; color:#9ca3af; }
.wz-bars { display:flex; gap:6px; height:4px; flex:1; margin:0 16px; }
.wz-bar { height:100%; width:33.33%; border-radius:99px; }
.wz-bar-active { background:#fff; }
.wz-bar-inactive { background:rgba(255,255,255,0.2); }
.wz-card-text { display:flex; align-items:flex-start; gap:16px; padding:0 8px 8px; }
.wz-card-tag { font-size:1.5rem; font-weight:700; line-height:1; margin:0; }
.wz-card-desc { font-size:0.875rem; color:#d1d5db; line-height:1.6; margin:0; }
.wz-footer { display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:32px; width:100%; margin-top:auto; }
@media (min-width:768px) { .wz-footer { flex-direction:row; margin-top:48px; } }
.wz-users { display:flex; align-items:center; gap:16px; background:rgba(0,0,0,0.2); backdrop-filter:blur(8px); padding:8px 24px 8px 8px; border-radius:9999px; border:1px solid rgba(255,255,255,0.05); }
.wz-avatars { display:flex; }
.wz-avatar { width:40px; height:40px; border-radius:50%; border:2px solid #1a1a1a; object-fit:cover; margin-left:-12px; }
.wz-avatar:first-child { margin-left:0; }
.wz-users-text { font-size:0.875rem; font-weight:700; margin:0; }
.wz-rotator { position:relative; width:128px; height:128px; display:flex; align-items:center; justify-content:center; }
.wz-rotator-inner { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; z-index:10; }
.wz-rotator-btn { width:40px; height:40px; background:rgba(255,255,255,0.1); border-radius:50%; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px); border:1px solid rgba(255,255,255,0.2); }
.wz-rotator-icon { width:20px; height:20px; background:#ef4444; border-radius:4px; display:flex; align-items:center; justify-content:center; transform:rotate(12deg); color:#fff; }
@keyframes wz-spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
.wz-rotator-svg { width:100%; height:100%; animation:wz-spin 10s linear infinite; }
.wz-social { display:flex; align-items:center; gap:32px; }
.wz-social-text { font-size:0.875rem; font-weight:500; color:#9ca3af; margin:0; }
.wz-icons { display:flex; gap:16px; }
.wz-icon-link { width:40px; height:40px; border-radius:50%; border:1px solid rgba(255,255,255,0.1); display:flex; align-items:center; justify-content:center; color:#9ca3af; transition:all 0.3s; cursor:pointer; text-decoration:none; }
.wz-icon-link:hover { background:rgba(255,255,255,0.1); color:#fff; }

/* ── Product Card Section ─────────────────────────────────────────────────── */
.pc-outer { display: flex; align-items: center; justify-content: center; padding: 40px 24px; font-family: Inter, system-ui, sans-serif; }
.pc-card { background: #ffffff; border-radius: 2rem; box-shadow: 0 30px 60px -12px rgba(0,0,0,0.1); width: 100%; max-width: 1000px; padding: 56px 64px; }
.pc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: center; }
.pc-img-col { display: flex; justify-content: center; align-items: center; }
.pc-img { width: 100%; height: auto; transform: scale(1.08); filter: drop-shadow(0 20px 40px rgba(0,0,0,0.18)); display: block; }
.pc-details { display: flex; flex-direction: column; gap: 28px; }
.pc-title { font-size: 2.8rem; font-weight: 700; letter-spacing: -0.03em; margin: 0 0 16px; line-height: 1.1; }
.pc-desc { color: #6b7280; font-size: 1.05rem; line-height: 1.7; margin: 0; }
.pc-buy { display: flex; flex-direction: column; gap: 20px; }
.pc-price { font-size: 2.2rem; font-weight: 700; letter-spacing: -0.03em; margin: 0; }
.pc-btns { display: flex; flex-wrap: wrap; gap: 12px; }
.pc-btn-primary { color: #fff; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; border: none; cursor: pointer; transition: filter 0.2s; }
.pc-btn-primary:hover { filter: brightness(0.9); }
.pc-btn-secondary { background: transparent; padding: 12px 28px; border-radius: 8px; font-weight: 600; font-size: 14px; border: 1px solid; cursor: pointer; transition: background 0.2s; }
.pc-btn-secondary:hover { background: #f0f4ff; }
.pc-rating { display: flex; align-items: center; gap: 10px; }
.pc-stars { display: flex; gap: 2px; }
.pc-star { width: 18px; height: 18px; fill: #fb923c; }
.pc-rating-num { font-size: 14px; font-weight: 600; }
.pc-review-link { font-size: 14px; color: #3b82f6; text-decoration: underline; text-underline-offset: 3px; }
.pc-feats-wrap { padding-top: 24px; border-top: 1px solid #f3f4f6; }
.pc-feats-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: #9ca3af; margin: 0 0 20px; }
.pc-feats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.pc-feat { display: flex; flex-direction: column; align-items: center; gap: 8px; opacity: 0.7; text-align: center; transition: opacity 0.3s; }
.pc-feat:hover { opacity: 1; }
.pc-feat-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; margin: 0; }
@media (max-width: 768px) {
  .pc-card { padding: 28px 20px; }
  .pc-grid { grid-template-columns: 1fr; gap: 32px; }
  .pc-title { font-size: 2rem; }
}

/* ── Creative Collective Templates ────────────────────────────────────────── */
/* Navbar */
.ccn-header { border-bottom:1px solid #f3f4f6; position:sticky; top:0; z-index:50; font-family:Inter,system-ui,sans-serif; }
.ccn-inner { max-width:1200px; margin:0 auto; padding:0 24px; height:72px; display:flex; align-items:center; justify-content:space-between; }
.ccn-brand { font-size:1.1rem; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; }
.ccn-desktop-nav { display:flex; gap:36px; }
.ccn-link { font-size:14px; font-weight:500; text-decoration:none; }
.ccn-link:hover { color:#1a1a1a !important; }
.ccn-link-active { border-bottom:2px solid currentColor; padding-bottom:2px; }
.ccn-ham { background:none; border:none; cursor:pointer; padding:8px; display:none; }
.ccn-overlay { position:fixed; inset:0; z-index:100; display:none; flex-direction:column; font-family:Inter,system-ui,sans-serif; transform:translateX(100%); transition:transform 0.3s ease-in-out; }
.ccn-overlay.ccn-ovl-show { display:flex; transform:translateX(0); }
.ccn-ovl-head { display:flex; justify-content:space-between; align-items:center; padding:0 24px; height:72px; border-bottom:1px solid #f3f4f6; }
.ccn-close { background:none; border:none; cursor:pointer; font-size:1.4rem; padding:8px; }
.ccn-ovl-nav { display:flex; flex-direction:column; padding:40px 24px; gap:32px; }
.ccn-ovl-link { font-size:1.6rem; font-weight:300; text-transform:uppercase; letter-spacing:0.12em; text-decoration:none; transition:padding-left 0.3s; }
.ccn-ovl-link:hover { padding-left:16px; }
/* Hero */
.cch-section { height:65vh; background-size:cover; background-position:center; transition:background-image 1.5s ease-in-out; position:relative; display:flex; align-items:center; padding:0 24px; font-family:Inter,system-ui,sans-serif; }
.cch-overlay { position:absolute; inset:0; background:rgba(0,0,0,0.45); z-index:1; }
.cch-content { max-width:1200px; margin:0 auto; width:100%; position:relative; z-index:2; }
.cch-heading { font-size:3rem; font-weight:700; letter-spacing:-0.02em; text-transform:uppercase; line-height:1.15; margin:0 0 8px; max-width:560px; }
.cch-subtitle { font-size:1.15rem; opacity:0.9; font-weight:300; margin:0; }
.cch-dots { position:absolute; bottom:28px; left:50%; transform:translateX(-50%); display:flex; gap:10px; z-index:2; }
.cch-dot { width:8px; height:8px; border-radius:50%; border:none; cursor:pointer; padding:0; background:rgba(255,255,255,0.4); transition:all 0.3s ease; }
.cch-dot.cch-dot-active { background:#fff; transform:scale(1.2); }
/* Projects */
.ccp-section { padding:56px 24px; font-family:Inter,system-ui,sans-serif; }
.ccp-grid { max-width:1200px; margin:0 auto; display:grid; grid-template-columns:repeat(4,1fr); gap:28px; }
.ccp-card { background:#fff; box-shadow:0 4px 6px -1px rgba(0,0,0,0.05); transition:all 0.3s ease; overflow:hidden; }
.ccp-card:hover { transform:translateY(-5px); box-shadow:0 20px 25px -5px rgba(0,0,0,0.1); }
.ccp-img-wrap { aspect-ratio:4/5; overflow:hidden; }
.ccp-img { width:100%; height:100%; object-fit:cover; display:block; transition:transform 0.5s ease; }
.ccp-card:hover .ccp-img { transform:scale(1.05); }
.ccp-info { padding:18px 20px; display:flex; justify-content:space-between; align-items:center; }
.ccp-title { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.1em; margin:0 0 4px; }
.ccp-cat { font-size:10px; color:#9ca3af; font-style:italic; margin:0; }
.ccp-btn { border:1px solid #e5e7eb; font-size:10px; text-transform:uppercase; letter-spacing:0.05em; padding:6px 12px; font-weight:700; background:transparent; cursor:pointer; white-space:nowrap; transition:all 0.2s; }
.ccp-btn:hover { background:#1a1a1a; color:#fff; border-color:#1a1a1a; }
/* Footer */
.ccf-footer { border-top:1px solid #f3f4f6; padding:40px 24px; font-family:Inter,system-ui,sans-serif; }
.ccf-inner { max-width:1200px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; gap:20px; }
.ccf-copy { font-size:11px; color:#9ca3af; letter-spacing:0.05em; text-transform:uppercase; margin:0; }
.ccf-socials { display:flex; gap:20px; }
.ccf-social { display:flex; transition:opacity 0.2s; }
.ccf-social:hover { opacity:0.5; }
@media (max-width:768px) {
  .ccn-desktop-nav { display:none; }
  .ccn-ham { display:block; }
  .cch-section { height:50vh; }
  .cch-heading { font-size:2rem; }
  .ccp-grid { grid-template-columns:1fr 1fr; gap:16px; }
  .ccp-section { padding:40px 16px; }
  .ccf-inner { flex-direction:column; text-align:center; }
}

/* ── SoleMate Templates ───────────────────────────────────────────────────── */
/* Navbar */
.smn-header { border-bottom: 1px solid #f3f4f6; position: sticky; top: 0; z-index: 50; font-family: Inter, system-ui, sans-serif; }
.smn-inner { max-width: 1200px; margin: 0 auto; padding: 0 16px; height: 72px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.smn-search-wrap { width: 220px; position: relative; flex-shrink: 0; }
.smn-search { width: 100%; border: 1px solid #d1d5db; border-radius: 2px; padding: 6px 36px 6px 10px; font-size: 13px; outline: none; box-sizing: border-box; }
.smn-search-icon { width: 14px; height: 14px; position: absolute; right: 10px; top: 50%; transform: translateY(-50%); color: #9ca3af; }
.smn-center { display: flex; flex-direction: column; align-items: center; flex: 1; }
.smn-links { display: flex; align-items: center; gap: 24px; margin-bottom: 2px; }
.smn-link { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; font-weight: 600; text-decoration: none; padding-bottom: 2px; border-bottom: 2px solid transparent; }
.smn-link:hover { opacity: 0.5; }
.smn-cart { position: relative; cursor: pointer; }
.smn-cart-count { position: absolute; top: -7px; right: -8px; background: #ef4444; color: #fff; font-size: 9px; width: 15px; height: 15px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; }
.smn-link.smn-link-active { border-bottom: 2px solid currentColor !important; }
.smn-brand { font-size: 1.6rem; font-weight: 700; letter-spacing: -0.02em; font-style: italic; margin: 0; line-height: 1.1; }
.smn-spacer { width: 220px; flex-shrink: 0; }
/* Hero */
.smh-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; padding: 4px; background: #fff; font-family: Inter, system-ui, sans-serif; }
.smh-panel { position: relative; aspect-ratio: 4/5; overflow: hidden; cursor: pointer; }
.smh-panel-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.smh-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.1); display: flex; align-items: center; justify-content: center; transition: background 0.3s ease; }
.smh-panel:hover .smh-overlay { background: rgba(0,0,0,0.3); }
.smh-btn { border: 2px solid #fff; color: #fff; background: transparent; padding: 6px 20px; text-transform: uppercase; font-weight: 600; font-size: 13px; letter-spacing: 0.05em; cursor: pointer; transition: all 0.3s ease; }
.smh-btn:hover { background: #fff; color: #000; }
/* Categories */
.smc-section { padding: 48px 24px; font-family: Inter, system-ui, sans-serif; }
.smc-wrap { max-width: 1200px; margin: 0 auto; }
.smc-tabs { display: flex; justify-content: center; gap: 40px; margin-bottom: 32px; }
.smc-tab { background: none; border: none; font-size: 14px; font-weight: 600; cursor: pointer; padding-bottom: 4px; border-bottom: 2px solid transparent; transition: border-color 0.2s; }
.smc-tab-active { border-bottom-color: currentColor !important; }
.smc-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; }
.smc-img { aspect-ratio: 1/1; object-fit: cover; border-radius: 2px; width: 100%; display: block; }
/* Products */
.smp-section { padding: 48px 24px; font-family: Inter, system-ui, sans-serif; }
.smp-wrap { max-width: 1200px; margin: 0 auto; }
.smp-title { text-align: center; font-size: 1rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.15em; margin: 0 0 40px; }
.smp-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 20px; }
.smp-card { text-align: center; }
.smp-img-wrap { background: #f9fafb; padding: 16px; border-radius: 2px; margin-bottom: 12px; overflow: hidden; }
.smp-img { width: 100%; height: 112px; object-fit: contain; display: block; transition: transform 0.3s; }
.smp-card:hover .smp-img { transform: scale(1.08); }
.smp-name { font-size: 11px; font-weight: 700; margin: 0 0 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.smp-price { font-size: 10px; color: #6b7280; margin: 0 0 10px; }
.smp-btn { background: #1a1a1a; color: #fff; font-size: 9px; padding: 6px 14px; text-transform: uppercase; font-weight: 700; border: none; cursor: pointer; letter-spacing: 0.05em; transition: background 0.2s; }
.smp-btn:hover { background: #333; }
/* Footer */
.smf-footer { padding: 40px 24px; font-family: Inter, system-ui, sans-serif; }
.smf-inner { max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.smf-links { display: flex; gap: 32px; }
.smf-link { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; text-decoration: none; opacity: 0.8; }
.smf-link:hover { opacity: 1; }
.smf-socials { display: flex; gap: 20px; }
.smf-social { display: flex; transition: opacity 0.2s; }
.smf-social:hover { opacity: 0.6; }
@media (max-width: 768px) {
  .smn-search-wrap, .smn-spacer { display: none; }
  .smh-grid { grid-template-columns: repeat(2, 1fr); }
  .smc-tabs { gap: 16px; }
  .smc-grid { grid-template-columns: repeat(3, 1fr); }
  .smp-grid { grid-template-columns: repeat(2, 1fr); }
  .smf-inner { flex-direction: column; }
}

/* ── AetherFlow Product Section ───────────────────────────────────────────── */
.af-outer { padding: 32px; font-family: Inter, system-ui, sans-serif; }
.af-grid { max-width: 960px; margin: 0 auto; display: grid; grid-template-columns: 2fr 1fr; gap: 24px; align-items: stretch; }
.af-left-card { background: #fff; border-radius: 2rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.08); overflow: hidden; display: flex; flex-direction: column; }
.af-right-card { background: #fff; border-radius: 2rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.08); padding: 40px; display: flex; flex-direction: column; }
.af-hero-area { background: linear-gradient(135deg,#f9fafb 0%,#f3f4f6 100%); border-bottom: 1px solid rgba(0,0,0,0.03); padding: 56px 48px; display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 24px; min-height: 340px; }
.af-hero-text { max-width: 240px; }
.af-title { font-size: 2.8rem; font-weight: 700; letter-spacing: -0.04em; line-height: 1.1; margin: 0 0 8px; }
.af-subtitle { color: #6b7280; font-size: 1rem; margin: 0 0 32px; font-weight: 300; }
.af-cta-btn { background: #1a1a1a; color: #fff; padding: 14px 36px; border-radius: 9999px; font-weight: 600; font-size: 13px; letter-spacing: 0.04em; border: none; cursor: pointer; transition: transform 0.3s, box-shadow 0.3s; }
.af-cta-btn:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.1); }
.af-main-img-wrap { flex: 1; display: flex; justify-content: center; max-width: 280px; }
.af-main-img { width: 100%; height: auto; object-fit: contain; filter: drop-shadow(0 24px 32px rgba(0,0,0,0.15)); transition: opacity 0.3s ease, transform 0.3s ease; }
.af-main-img.af-changing { opacity: 0; transform: translateY(12px) scale(0.96); }
.af-gallery { padding: 28px 32px; background: #fff; display: flex; flex-wrap: wrap; gap: 12px; }
.af-thumb { width: 88px; height: 88px; border-radius: 1.2rem; overflow: hidden; padding: 8px; display: flex; align-items: center; justify-content: center; background: #f9fafb; border: 2px solid transparent; cursor: pointer; transition: all 0.25s ease; }
.af-thumb:hover { background: #fff; box-shadow: 0 8px 16px rgba(0,0,0,0.06); transform: translateY(-3px); }
.af-thumb.af-thumb-active { border-color: #1a1a1a; background: #fff; box-shadow: 0 10px 15px rgba(0,0,0,0.1); }
.af-thumb-img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
.af-specs-section { flex-grow: 1; }
.af-section-title { font-size: 1.15rem; font-weight: 700; letter-spacing: -0.02em; margin: 0 0 28px; }
.af-specs { display: flex; flex-direction: column; gap: 24px; }
.af-spec-item {}
.af-spec-label { color: #9ca3af; font-size: 10px; text-transform: uppercase; letter-spacing: 0.15em; margin: 0 0 6px; }
.af-spec-value { font-weight: 600; font-size: 1.05rem; margin: 0; }
.af-buy-section { margin-top: 36px; padding-top: 28px; border-top: 1px solid #f3f4f6; }
.af-select-wrap { margin-bottom: 20px; }
.af-select-label { font-size: 10px; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.15em; display: block; margin-bottom: 10px; }
.af-select-box { position: relative; }
.af-select { width: 100%; background: #f9fafb; border: 2px solid transparent; border-radius: 1rem; padding: 14px 18px; font-size: 14px; font-weight: 600; outline: none; cursor: pointer; appearance: none; transition: border-color 0.2s; }
.af-select:hover { border-color: #e5e7eb; }
.af-arrow { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); pointer-events: none; opacity: 0.4; font-size: 10px; }
.af-price-row { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 14px; }
.af-price { font-size: 1.8rem; font-weight: 700; letter-spacing: -0.04em; margin: 0; }
.af-stock { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #16a34a; margin: 0; }
.af-buy-btn { background: #1a1a1a; color: #fff; width: 100%; padding: 16px; border-radius: 1rem; font-weight: 700; font-size: 13px; letter-spacing: 0.12em; text-transform: uppercase; border: none; cursor: pointer; transition: transform 0.3s, box-shadow 0.3s; }
.af-buy-btn:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(0,0,0,0.1); }
@media (max-width: 768px) {
  .af-outer { padding: 16px; }
  .af-grid { grid-template-columns: 1fr; }
  .af-hero-area { flex-direction: column; padding: 32px 24px; min-height: auto; }
  .af-hero-text { max-width: 100%; text-align: center; }
  .af-main-img-wrap { max-width: 200px; margin: 0 auto; }
  .af-title { font-size: 2rem; }
  .af-gallery { justify-content: center; }
  .af-thumb { width: 64px; height: 64px; }
  .af-right-card { padding: 28px 24px; }
}

/* ── HomeHero Templates ───────────────────────────────────────────────────── */
@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@700&family=Inter:wght@400;500;700;800&display=swap');
@keyframes hh-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
@keyframes hh-gs-lift { to { filter: grayscale(0); } }

/* Navbar */
.hhn-header { border-bottom: 1px solid #f9fafb; padding: 20px 24px; position: sticky; top: 0; z-index: 40; }
.hhn-nav { max-width: 1280px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; font-family: Inter, system-ui, sans-serif; }
.hhn-left { display: flex; align-items: center; gap: 48px; }
.hhn-logo { display: flex; align-items: center; gap: 8px; }
.hhn-badge { color: #fff; padding: 5px 7px; border-radius: 4px; font-weight: 700; font-size: 13px; letter-spacing: -0.05em; }
.hhn-brand { font-weight: 700; font-size: 1.15rem; letter-spacing: -0.02em; }
.hhn-links { display: flex; gap: 32px; }
.hhn-link { font-size: 14px; font-weight: 500; color: #6b7280; text-decoration: none; transition: color 0.2s; }
.hhn-link:hover { color: #1a1a1a; }
.hhn-ham { display: none; background: none; border: none; cursor: pointer; padding: 8px; color: inherit; }
.hhn-overlay { position: fixed; inset: 0; z-index: 50; display: none; flex-direction: column; }
.hhn-overlay.hhn-ovl-active { display: flex; }
.hhn-ovl-head { display: flex; justify-content: space-between; align-items: center; padding: 24px; border-bottom: 1px solid #f3f4f6; }
.hhn-close { background: none; border: none; font-size: 22px; cursor: pointer; padding: 8px; }
.hhn-ovl-links { padding: 32px; display: flex; flex-direction: column; gap: 28px; }
.hhn-ovl-link { font-family: 'Oswald', Impact, sans-serif; font-size: 2.2rem; text-transform: uppercase; letter-spacing: -0.02em; text-decoration: none; transition: color 0.2s; }
.hhn-ovl-foot { margin-top: auto; padding: 28px; border-top: 1px solid #f3f4f6; }
.hhn-cta-btn { width: 100%; color: #fff; padding: 18px; border-radius: 12px; font-weight: 700; font-size: 1rem; border: none; cursor: pointer; }
@media (max-width: 768px) {
  .hhn-ham { display: block; }
  .hhn-links { display: none; }
}

/* Hero */
.hh-hero { position: relative; overflow: hidden; font-family: Inter, system-ui, sans-serif; }
.hh-hero-inner { position: relative; max-width: 1280px; margin: 0 auto; padding: 72px 24px 140px; }
.hh-portrait { position: absolute; z-index: 1; animation: hh-float 3s ease-in-out infinite; }
.hh-shape { position: absolute; width: 80%; height: 85%; border-radius: 4px; transform: rotate(-5deg); z-index: 0; }
.hh-portrait-img { width: 100%; border-radius: 8px; box-shadow: 0 10px 25px rgba(0,0,0,0.12); display: block; position: relative; z-index: 1; transition: filter 0.5s; }
.hh-gs { filter: grayscale(1); }
.hh-portrait-img:hover { filter: none !important; }
.hh-center { position: relative; z-index: 10; text-align: center; max-width: 560px; margin: 0 auto; }
.hh-heading { font-family: 'Oswald', Impact, sans-serif; font-size: 4rem; font-weight: 700; letter-spacing: -0.02em; line-height: 0.92; margin: 0 0 20px; text-transform: uppercase; }
.hh-subtitle { color: #6b7280; font-size: 1rem; line-height: 1.7; margin-bottom: 36px; }
.hh-form { display: flex; max-width: 420px; margin: 0 auto; }
.hh-email { flex: 1; padding: 16px 20px; background: #f3f4f6; border: 1px solid transparent; border-radius: 12px 0 0 12px; outline: none; font-size: 14px; }
.hh-cta-btn { padding: 16px 20px; color: #fff; border: none; border-radius: 0 12px 12px 0; font-weight: 700; font-size: 14px; cursor: pointer; white-space: nowrap; }
.hh-phone-wrap { margin-top: 80px; display: flex; justify-content: center; position: relative; z-index: 20; }
.hh-phone { width: 240px; border: 8px solid #111827; border-radius: 2.5rem; overflow: hidden; box-shadow: 0 30px 60px rgba(0,0,0,0.22); background: #fff; aspect-ratio: 9/19; }
.hh-phone-bar { height: 28px; background: #f9fafb; display: flex; align-items: center; justify-content: center; }
.hh-phone-pill { width: 56px; height: 3px; background: #d1d5db; border-radius: 9999px; }
.hh-phone-content { padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.hh-phone-user { display: flex; align-items: center; gap: 7px; }
.hh-phone-avatar { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 9px; font-weight: 700; }
.hh-phone-name { font-size: 11px; font-weight: 700; }
.hh-phone-msg { padding: 10px; border-radius: 14px; font-size: 9px; line-height: 1.6; color: #312e81; }
.hh-phone-item { height: 36px; background: #f9fafb; border-radius: 10px; display: flex; align-items: center; padding: 0 10px; justify-content: space-between; }
.hh-phone-label { font-size: 8px; color: #9ca3af; }
.hh-phone-badge { font-size: 8px; font-weight: 700; padding: 2px 7px; border-radius: 9999px; }
.hh-mob-strip { display: none; overflow-x: auto; gap: 20px; padding: 8px 24px 56px; scrollbar-width: none; }
.hh-mob-strip::-webkit-scrollbar { display: none; }
.hh-mob-portrait { flex-shrink: 0; width: 110px; position: relative; }
.hh-mob-shape { position: absolute; width: 36px; height: 36px; border-radius: 4px; transform: rotate(-5deg); top: -7px; left: -7px; z-index: 0; }
.hh-mob-img { width: 100%; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); display: block; position: relative; z-index: 1; }
@media (max-width: 768px) {
  .hh-portrait { display: none; }
  .hh-hero-inner { padding: 48px 24px 32px; }
  .hh-heading { font-size: 2.8rem; }
  .hh-form { flex-direction: column; gap: 8px; }
  .hh-email { border-radius: 12px; }
  .hh-cta-btn { border-radius: 12px; }
  .hh-phone-wrap { margin-top: 48px; }
  .hh-mob-strip { display: flex; }
}

/* ── The Qi Templates ────────────────────────────────────────────────────── */
/* Qi Navbar */
.qi-header { position: sticky; top: 0; z-index: 50; border-bottom: 1px solid #e5e7eb; }
.qi-nav { max-width: 1440px; margin: 0 auto; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; font-family: Inter, system-ui, sans-serif; }
.qi-nav-left { display: flex; align-items: center; width: 33%; }
.qi-nav-center { width: 33%; text-align: center; }
.qi-nav-right { display: flex; justify-content: flex-end; align-items: center; gap: 32px; width: 33%; }
.qi-brand { font-family: 'Cormorant Garamond', 'Palatino Linotype', Georgia, serif; font-size: 1.5rem; font-weight: 600; font-style: italic; text-decoration: none; }
.qi-nav-link { font-size: 11px; letter-spacing: 0.15em; font-weight: 400; text-transform: uppercase; text-decoration: none; color: inherit; }
.qi-count { opacity: 0.5; }
.qi-nav-links { display: flex; gap: 32px; }
.qi-ham { display: none; flex-direction: column; gap: 5px; background: none; border: none; cursor: pointer; padding: 4px; }
.qi-ham span { display: block; height: 1.5px; width: 22px; background: currentColor; }
.qi-overlay { position: fixed; inset: 0; z-index: 100; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 32px; }
.qi-overlay.qi-overlay-active { display: flex; }
.qi-close { position: absolute; top: 24px; right: 24px; background: none; border: none; font-size: 24px; cursor: pointer; color: inherit; }
.qi-overlay-link { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 3rem; font-style: italic; text-decoration: none; color: inherit; }
.qi-account { display: block; }
@media (max-width: 768px) {
  .qi-ham { display: flex; }
  .qi-nav-links { display: none; }
  .qi-account { display: none; }
  .qi-nav-right { gap: 16px; }
}

/* Qi Hero */
@keyframes qi-fade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.qi-hero-section { min-height: 80vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 96px 16px; overflow: hidden; font-family: Inter, system-ui, sans-serif; }
.qi-hero-inner { width: 100%; display: flex; flex-direction: column; align-items: center; }
.qi-hero-heading { font-family: 'Cormorant Garamond', 'Palatino Linotype', Georgia, serif; font-size: 12rem; font-weight: 400; letter-spacing: -0.02em; line-height: 0.85; text-transform: uppercase; text-align: center; margin: 0; position: relative; z-index: 2; pointer-events: none; }
.qi-hero-img-wrap { position: relative; z-index: 1; width: 380px; aspect-ratio: 3/4; margin-top: -5vw; overflow: hidden; box-shadow: 0 25px 50px rgba(0,0,0,0.25); animation: qi-fade 1.2s ease-out forwards; }
.qi-hero-img { width: 100%; height: 100%; object-fit: cover; transform: scale(1.1); transition: transform 2s ease; }
.qi-hero-img-wrap:hover .qi-hero-img { transform: scale(1); }
.qi-hero-heading-bottom { margin-top: -7vw; }
.qi-hero-desc { margin-top: 48px; text-align: center; }
.qi-hero-desc-text { font-size: 10px; letter-spacing: 0.25em; line-height: 1.8; max-width: 280px; text-transform: uppercase; opacity: 0.6; }
@media (max-width: 768px) {
  .qi-hero-section { padding: 48px 16px; }
  .qi-hero-heading { font-size: 18vw; }
  .qi-hero-img-wrap { width: 200px; margin-top: -2.5rem; }
  .qi-hero-heading-bottom { margin-top: -3rem; }
}

/* Qi Products */
.qi-prods-section { padding: 96px 24px; border-top: 1px solid #f3f4f6; font-family: Inter, system-ui, sans-serif; }
.qi-prods-inner { max-width: 1440px; margin: 0 auto; }
.qi-prods-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 64px; }
.qi-prods-heading { font-family: 'Cormorant Garamond', 'Palatino Linotype', Georgia, serif; font-size: 4.5rem; font-style: italic; font-weight: 400; margin: 0; }
.qi-prods-viewall { font-size: 11px; letter-spacing: 0.15em; font-weight: 400; text-transform: uppercase; text-decoration: none; padding-bottom: 4px; border-bottom: 1px solid; }
.qi-prods-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 32px; }
.qi-prod-card { cursor: pointer; }
.qi-prod-offset { transform: translateY(60px); }
.qi-prod-img-wrap { aspect-ratio: 4/5; overflow: hidden; background: #f0f0ed; margin-bottom: 24px; }
.qi-prod-img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.7s ease; }
.qi-prod-img-wrap:hover .qi-prod-img { transform: scale(1.05); }
.qi-prod-info { display: flex; justify-content: space-between; align-items: flex-end; }
.qi-prod-name { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 1.5rem; font-weight: 400; margin: 0 0 4px; }
.qi-prod-sub { font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; opacity: 0.5; margin: 0; }
.qi-prod-price { font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; margin: 0; }
@media (max-width: 768px) {
  .qi-prods-section { padding: 48px 16px; }
  .qi-prods-header { flex-direction: column; align-items: flex-start; gap: 16px; margin-bottom: 40px; }
  .qi-prods-heading { font-size: 2.5rem; }
  .qi-prods-grid { grid-template-columns: 1fr; gap: 40px; }
  .qi-prod-offset { transform: none; }
}

/* ── Smart Home Dashboard ─────────────────────────────────────────────────── */
.shd-glass{background:rgba(255,255,255,0.05);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.1)}
.shd-inner{display:flex;gap:1.25rem}
.shd-sidebar{border-radius:2.5rem;width:72px;display:flex;flex-direction:column;align-items:center;padding:2rem 0;justify-content:space-between;flex-shrink:0}
.shd-nav-btn{padding:10px;background:none;border-radius:14px;border:none;color:rgba(255,255,255,0.4);cursor:pointer}
.shd-nav-btn.active{background:rgba(255,255,255,0.12);color:#fff}
.shd-avatar{width:38px;height:38px;border-radius:50%;overflow:hidden;border:1px solid rgba(255,255,255,0.2)}
.shd-avatar img{width:100%;height:100%;object-fit:cover}
.shd-grid{flex:1;display:grid;grid-template-columns:repeat(12,1fr);gap:1.25rem}
.shd-s6{grid-column:span 6/span 6}
.shd-s3{grid-column:span 3/span 3}
.shd-s6r2{grid-column:span 6/span 6;grid-row:span 2/span 2}
.shd-cam{height:320px;position:relative;border-radius:2.5rem;overflow:hidden}
.shd-cam img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.shd-cam-overlay{position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.6),transparent)}
.shd-pill{position:absolute;top:1.25rem;padding:5px 14px;background:rgba(255,255,255,0.12);backdrop-filter:blur(12px);border-radius:999px;border:1px solid rgba(255,255,255,0.2);font-size:.85rem;font-weight:500}
.shd-live{display:flex;align-items:center;gap:6px;font-size:.7rem;font-weight:700;letter-spacing:.1em}
.shd-live-dot{width:8px;height:8px;border-radius:50%;background:#ef4444;display:inline-block;animation:shd-pulse 1.5s infinite}
@keyframes shd-pulse{0%,100%{opacity:1}50%{opacity:.4}}
.shd-cam-info{position:absolute;bottom:1.5rem;left:1.5rem}
.shd-plug{border-radius:2.5rem;padding:2rem;display:flex;flex-direction:column;align-items:center;justify-content:space-between}
.shd-plug h3{font-size:1.8rem;font-weight:300;margin:0}
.shd-plug p{color:rgba(255,255,255,0.4);margin:4px 0 0;font-size:.9rem}
.shd-ring-wrap{position:relative;display:flex;align-items:center;justify-content:center;padding:1rem 0}
.shd-ring-inner{position:absolute;display:flex;flex-direction:column;align-items:center}
.shd-progress-circle{transition:stroke-dashoffset .8s ease-out;transform:rotate(-90deg);transform-origin:50% 50%}
.shd-scene{border-radius:2.5rem;padding:1.5rem 2rem;display:flex;align-items:center;justify-content:space-between}
.shd-icon-box{width:52px;height:52px;background:rgba(255,255,255,0.1);border-radius:14px;display:flex;align-items:center;justify-content:center}
.shd-play-btn{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,0.2);background:none;display:flex;align-items:center;justify-content:center;cursor:pointer;color:#fff}
.shd-tv-card{border-radius:2.5rem;padding:1.75rem 2rem;display:flex;flex-direction:column;justify-content:space-between;transition:background .5s,color .5s}
.shd-toggle{width:48px;height:26px;border-radius:999px;cursor:pointer;position:relative;transition:background .3s;border:none;padding:0;display:inline-block}
.shd-toggle.on{background:#fff}.shd-toggle.off{background:rgba(255,255,255,0.2)}
.shd-toggle-dot{width:18px;height:18px;border-radius:50%;position:absolute;top:4px;transition:left .3s;pointer-events:none;background:#fff}
.shd-toggle.on .shd-toggle-dot{left:26px}
.shd-toggle.off .shd-toggle-dot{left:4px}
.shd-music{border-radius:3rem;padding:2rem;display:flex;flex-direction:column}
.shd-spotify-pill{display:flex;align-items:center;gap:8px;background:rgba(29,185,84,0.15);padding:4px 12px;border-radius:999px;border:1px solid rgba(29,185,84,0.2);font-size:.75rem;color:#1db954;font-weight:500}
.shd-spotify-dot{width:16px;height:16px;border-radius:50%;background:#1db954;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.shd-music-body{flex:1;display:flex;gap:2rem;align-items:center;justify-content:center;margin-top:1.5rem}
.shd-album{width:160px;height:160px;border-radius:1.5rem;overflow:hidden;transform:rotate(3deg);box-shadow:0 20px 60px rgba(0,0,0,.4);flex-shrink:0}
.shd-album img{width:100%;height:100%;object-fit:cover}
.shd-music-ctrl{display:flex;gap:2rem;align-items:center;margin-top:1.25rem}
.shd-ctrl-btn{background:none;border:none;color:rgba(255,255,255,0.4);cursor:pointer;padding:0}
.shd-play-main{width:60px;height:60px;border-radius:50%;background:#fff;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0}
.shd-gamepad{border-radius:2.5rem;padding:1.75rem 2rem;display:flex;flex-direction:column;justify-content:space-between}
.shd-light{border-radius:2.5rem;padding:1.75rem 2rem;display:flex;flex-direction:column;justify-content:flex-end;position:relative;overflow:hidden;cursor:ns-resize;user-select:none;min-height:180px}
.shd-light-fill{position:absolute;bottom:0;left:0;right:0;width:100%;background:rgba(180,199,188,0.2);transition:height .1s}
.shd-light-info{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;pointer-events:none}
.shd-bulb-ring{width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center}
@media(max-width:900px){
  .shd-sidebar{display:none}
  .shd-grid{grid-template-columns:1fr}
  .shd-s6,.shd-s3,.shd-s6r2{grid-column:auto;grid-row:auto}
}

/* ── Lumora Skincare Templates ────────────────────────────────────────────── */
.lu-nav { position: sticky; top: 0; z-index: 100; border-bottom: 1px solid #EBE9E1; font-family: 'Plus Jakarta Sans', sans-serif; }
.lu-nav-inner { max-width: 1440px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 24px 60px; }
.lu-nav-left { display: flex; align-items: center; gap: 24px; }
.lu-brand { font-family: 'Playfair Display', serif; font-size: 24px; font-weight: 700; letter-spacing: 0.02em; }
.lu-links { display: flex; gap: 40px; }
.lu-nav-link { text-decoration: none; color: inherit; font-size: 14px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.05em; transition: opacity 0.2s; }
.lu-nav-link:hover { opacity: 0.6; }
.lu-nav-right { display: flex; align-items: center; gap: 20px; }
.lu-icon-btn { background: none; border: none; cursor: pointer; padding: 0; color: inherit; position: relative; }
.lu-menu-btn { display: none; background: none; border: none; cursor: pointer; padding: 0; color: inherit; }
.lu-cart-badge { position: absolute; top: -8px; right: -8px; background: #1A1A1A; color: #FDFCF8; font-size: 10px; width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.lu-mobile-menu { 
  display: none; 
  position: absolute; 
  top: 0; 
  left: 0; 
  right: 0; 
  min-height: 100vh; 
  z-index: 200; 
  flex-direction: column; 
  padding: 24px 20px; 
  transition: all 0.3s ease;
}
.lu-mobile-menu.open { display: flex; animation: luFadeIn 0.3s ease; }
@keyframes luFadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }

@media (max-width: 768px) {
  .lu-nav-inner { padding: 16px 20px; }
  .lu-links { display: none; }
  .lu-menu-btn { display: block; }
}

.lu-hero { display: flex; background: #FDFCF8; min-height: 85vh; font-family: 'Plus Jakarta Sans', sans-serif; overflow: hidden; }
.lu-hero-content { flex: 1; padding: 80px 60px; display: flex; flex-direction: column; justify-content: center; position: relative; z-index: 2; }
.lu-tag { display: inline-block; background: #EBE9E1; padding: 4px 12px; border-radius: 99px; font-size: 12px; font-weight: 600; margin-bottom: 24px; width: fit-content; text-transform: uppercase; }
.lu-hero-title { font-family: 'Playfair Display', serif; font-size: 72px; line-height: 1.1; margin-bottom: 32px; color: #1A1A1A; }
.lu-cta { background: #1A1A1A; color: #FDFCF8; border: none; padding: 16px 40px; border-radius: 4px; font-size: 16px; font-weight: 600; cursor: pointer; width: fit-content; transition: transform 0.2s; }
.lu-cta:hover { transform: translateY(-2px); }
.lu-floating-card { margin-top: 60px; padding: 24px; background: #FFFFFF; border-radius: 12px; display: flex; gap: 20px; align-items: center; box-shadow: 0 10px 30px rgba(0,0,0,0.05); max-width: 430px; }
.lu-floating-card img { width: 80px; height: 80px; object-fit: cover; border-radius: 8px; }
.lu-f-name { font-weight: 700; margin-bottom: 4px; color: #1A1A1A; }
.lu-f-desc { font-size: 14px; color: #666; line-height: 1.4; }
.lu-hero-media { flex: 1.2; position: relative; }
.lu-hero-media img { width: 100%; height: 100%; object-fit: cover; }

@media (max-width: 768px) {
  .lu-hero { flex-direction: column-reverse; min-height: auto; }
  .lu-hero-content { padding: 40px 20px; }
  .lu-hero-title { font-size: 48px; }
  .lu-floating-card { margin-top: 40px; }
}

@keyframes luMarquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
.lu-marquee { background: #FFFFFF; border-top: 1px solid #EBE9E1; border-bottom: 1px solid #EBE9E1; padding: 24px 0; overflow: hidden; font-family: 'Plus Jakarta Sans', sans-serif; }
.lu-marquee-inner { display: flex; animation: luMarquee 30s linear infinite; width: max-content; }
.lu-marquee-item { display: flex; align-items: center; gap: 12px; padding: 0 30px; }
.lu-stars { color: #E2E8D5; font-size: 24px; letter-spacing: 2px; }
.lu-r-text { font-weight: 700; font-size: 14px; color: #1A1A1A; text-transform: uppercase; }
.lu-r-author { font-size: 12px; color: #666; }
.lu-sep { height: 40px; width: 1px; background: #EFEEE8; margin: 0 30px; }
.lu-trusted { font-weight: 800; font-size: 14px; color: #1A1A1A; align-self: center; white-space: nowrap; }

.lu-story { background: #FDFCF8; padding: 100px 60px; font-family: 'Plus Jakarta Sans', sans-serif; }
.lu-story-grid { max-width: 1200px; margin: 0 auto; display: flex; gap: 60px; align-items: center; }
.lu-story-text { flex: 1; }
.lu-story-tag { color: #666; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 16px; }
.lu-story-title { font-family: 'Playfair Display', serif; font-size: 48px; line-height: 1.2; margin-bottom: 32px; color: #1A1A1A; }
.lu-story-text p { font-size: 18px; line-height: 1.6; color: #333; margin-bottom: 24px; }
.lu-story-btn { background: transparent; color: #1A1A1A; border: 1px solid #1A1A1A; padding: 12px 32px; border-radius: 4px; font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.2s; }
.lu-story-btn:hover { background: #1A1A1A; color: #FDFCF8; }
.lu-story-images { flex: 1; position: relative; height: 500px; width: 100%; }
.lu-img-1 { position: absolute; top: 0; left: 0; width: 70%; height: 80%; object-fit: cover; border-radius: 12px; z-index: 1; }
.lu-img-2 { position: absolute; bottom: 0; right: 0; width: 60%; height: 70%; object-fit: cover; border-radius: 12px; border: 10px solid #FDFCF8; z-index: 2; }

@media (max-width: 768px) {
  .lu-story { padding: 60px 20px; }
  .lu-story-grid { flex-direction: column; }
  .lu-story-title { font-size: 36px; }
  .lu-story-images { height: 400px; }
}

.lu-products { background: #EFEEE8; padding: 100px 60px; font-family: 'Plus Jakarta Sans', sans-serif; }
.lu-prod-header { max-width: 1200px; margin: 0 auto 60px; text-align: center; }
.lu-prod-tagline { color: #666; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 16px; }
.lu-prod-title { font-family: 'Playfair Display', serif; font-size: 48px; color: #1A1A1A; }
.lu-prod-grid { max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: 30px; }
.lu-prod-card { background: #FFFFFF; border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; transition: transform 0.3s; }
.lu-prod-card:hover { transform: translateY(-10px); }
.lu-prod-img-wrap { position: relative; height: 300px; }
.lu-prod-img-wrap img { width: 100%; height: 100%; object-fit: cover; }
.lu-prod-tag { position: absolute; top: 12px; left: 12px; background: #FFFFFF; padding: 4px 10px; border-radius: 99px; font-size: 10px; font-weight: 700; color: #1A1A1A; }
.lu-wish-btn { position: absolute; top: 12px; right: 12px; background: #FFFFFF; width: 32px; height: 32px; border-radius: 50%; border: none; display: flex; align-items: center; justify-content: center; cursor: pointer; }
.lu-prod-info { padding: 20px; flex: 1; display: flex; flex-direction: column; }
.lu-prod-cat { color: #666; font-size: 12px; font-weight: 600; margin-bottom: 8px; }
.lu-prod-name { font-size: 18px; font-weight: 700; margin-bottom: 12px; flex: 1; color: #1A1A1A; }
.lu-prod-price-row { display: flex; align-items: center; gap: 8px; margin-bottom: 20px; }
.lu-price { font-weight: 700; font-size: 18px; color: #1A1A1A; }
.lu-old-price { color: #999; text-decoration: line-through; font-size: 14px; }
.lu-add-btn { background: #1A1A1A; color: #FFFFFF; border: none; padding: 12px; border-radius: 8px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: background 0.2s; }
.lu-add-btn:hover { background: #333; }

@media (max-width: 1024px) {
  .lu-prod-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 640px) {
  .lu-prod-grid { grid-template-columns: 1fr; }
  .lu-products { padding: 60px 20px; }
}

.lu-footer { background: #FFFFFF; padding: 60px 20px; text-align: center; border-top: 1px solid #EBE9E1; font-family: 'Plus Jakarta Sans', sans-serif; }
.lu-footer-brand { font-family: 'Playfair Display', serif; font-size: 32px; font-weight: 700; margin-bottom: 40px; letter-spacing: 0.02em; color: #1A1A1A; }
.lu-footer-links { display: flex; justify-content: center; align-items: center; gap: 40px; margin-bottom: 40px; flex-wrap: wrap; }\n@media (max-width: 768px) { .lu-footer-links { flex-direction: column; gap: 20px; } }
.lu-footer-links a { text-decoration: none; color: #1A1A1A; font-size: 14px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.05em; }
.lu-copyright { color: #999; font-size: 12px; letter-spacing: 0.05em; }

/* ── Veluno Skincare Templates ────────────────────────────────────────────── */
.vl-nav { display: flex; align-items: center; justify-content: space-between; padding: 20px 48px; border-bottom: 1px solid rgba(0,0,0,0.05); font-family: 'Inter', sans-serif; position: relative; z-index: 50; }
.vl-brand-flex { display: flex; align-items: center; gap: 8px; }
.vl-brand-text { font-size: 1.25rem; font-weight: 500; letter-spacing: -0.02em; }
.vl-links { display: flex; align-items: center; gap: 32px; }
.vl-nav-item { text-decoration: none; color: inherit; font-size: 0.85rem; font-weight: 400; letter-spacing: 0.02em; opacity: 0.8; transition: opacity 0.2s; }
.vl-nav-item:hover { opacity: 1; }
.vl-actions { display: flex; align-items: center; gap: 32px; }
.vl-search { display: flex; align-items: center; gap: 8px; background: #f9fafb; padding: 8px 16px; border-radius: 9999px; }
.vl-search-input { border: none; background: transparent; outline: none; font-size: 0.85rem; width: 140px; }
.vl-icons { display: flex; align-items: center; gap: 24px; }
.vl-cart-btn { background: none; border: none; cursor: pointer; position: relative; display: flex; align-items: center; justify-content: center; }
.vl-cart-badge { position: absolute; top: -6px; right: -8px; background: #000; color: #fff; font-size: 0.65rem; font-weight: 600; width: 16px; height: 16px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.vl-profile-img { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; }

.vl-hero { position: relative; min-height: 90vh; overflow: hidden; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; font-family: 'Inter', sans-serif; }
.vl-divider { position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: rgba(255,255,255,0.1); z-index: 1; transform: translateX(-50%); }
.vl-img-box { position: absolute; top: 0; bottom: 0; width: 50%; overflow: hidden; }
.vl-img-box:nth-child(2) { left: 0; }
.vl-img-box:nth-child(3) { right: 0; }
.vl-img { width: 100%; height: 100%; object-fit: cover; opacity: 0.6; transition: transform 0.8s ease, filter 0.8s ease; filter: grayscale(100%); }
.vl-hero:hover .vl-img { filter: grayscale(0%); transform: scale(1.05); opacity: 0.8; }
.vl-overlay-l { position: absolute; inset: 0; background: linear-gradient(to right, rgba(12,12,12,0.95) 0%, rgba(12,12,12,0.4) 100%); mix-blend-mode: multiply; }
.vl-overlay-r { position: absolute; inset: 0; background: linear-gradient(to left, rgba(12,12,12,0.95) 0%, rgba(12,12,12,0.4) 100%); mix-blend-mode: multiply; }
.vl-content { position: relative; z-index: 10; max-width: 800px; padding: 0 40px; }
.vl-h1 { font-size: clamp(4rem, 10vw, 8rem); font-weight: 300; letter-spacing: -0.04em; line-height: 1; margin: 0 0 24px; color: currentColor; }
.vl-h1 span { font-weight: 600; font-style: italic; }
.vl-desc { font-size: 1.1rem; line-height: 1.6; color: rgba(255,255,255,0.7); max-width: 480px; margin: 0 auto; }
.vl-scroll { position: absolute; bottom: 48px; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 12px; z-index: 10; }
.vl-scroll-ind { height: 48px; overflow: hidden; opacity: 0.5; }
.vl-scroll-text { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.2em; opacity: 0.4; }
.vl-tags { position: absolute; bottom: 48px; left: 48px; display: flex; align-items: center; gap: 16px; z-index: 10; font-size: 0.8rem; font-weight: 500; opacity: 0.6; text-transform: uppercase; letter-spacing: 0.1em; }
.vl-dot { width: 4px; height: 4px; background: currentColor; border-radius: 50%; opacity: 0.5; }

@media (max-width: 768px) {
  .vl-nav { padding: 16px 20px; }
  .vl-links, .vl-search { display: none; }
  .vl-h1 { font-size: 3.5rem; }
  .vl-tags { display: none; }
  .vl-img-box { width: 100%; opacity: 0.3; }
  .vl-img-box:nth-child(3) { display: none; }
  .vl-divider { display: none; }
}

/* ── Food Templates (Categories, Items, Footer) ───────────────────────── */
.fc-section { padding: 64px 48px; font-family: Outfit, system-ui, sans-serif; }
.fc-inner { max-width: 1100px; margin: 0 auto; }
.fc-heading { font-size: 2.5rem; font-weight: 900; margin: 0 0 32px; }
.fc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 20px; }
.fc-card { background-color: #fff; border: 3px solid #2d3436; border-radius: 16px; padding: 24px 16px; text-align: center; transition: all 0.2s ease; cursor: pointer; }
.fc-card:hover { transform: translate(-4px, -4px); box-shadow: 8px 8px 0px 0px #2d3436 !important; }
.fc-icon { font-size: 2.5rem; margin-bottom: 12px; display: inline-block; padding: 8px; border-radius: 12px; border: 2px solid #2d3436; }
.fc-name { font-size: 1.2rem; font-weight: 700; display: block; }

.fi-section { padding: 64px 48px; font-family: Outfit, system-ui, sans-serif; }
.fi-inner { max-width: 1100px; margin: 0 auto; }
.fi-heading { font-size: 2.5rem; font-weight: 900; margin: 0 0 32px; }
.fi-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; }
.fi-card { display: flex; flex-direction: row; background-color: #fff; border: 4px solid #2d3436; border-radius: 24px; overflow: hidden; transition: all 0.3s ease; }
.fi-card:hover { transform: translate(-4px, -4px); box-shadow: 12px 12px 0px 0px #2d3436 !important; }
.fi-img-wrap { width: 180px; position: relative; border-right: 4px solid #2d3436; flex-shrink: 0; }
.fi-img { width: 100%; height: 100%; object-fit: cover; }
.fi-price { position: absolute; top: 12px; right: 12px; padding: 4px 12px; border-radius: 999px; font-weight: 900; color: #fff; border: 2px solid #2d3436; font-size: 1.1rem; }
.fi-content { padding: 24px; display: flex; flex-direction: column; flex: 1; }
.fi-name { font-size: 1.4rem; font-weight: 800; margin: 0 0 8px; }
.fi-desc { color: #6b7280; font-size: 0.95rem; font-weight: 500; margin: 0 0 20px; flex: 1; }
.fi-btn { align-self: flex-start; color: #fff; border: 3px solid #2d3436; border-radius: 12px; padding: 10px 20px; font-size: 1rem; font-weight: 800; cursor: pointer; transition: all 0.15s ease; display: inline-flex; align-items: center; gap: 8px; }
.fi-btn:hover { background-color: #2d3436 !important; color: #fff !important; }
.fi-btn:active { transform: translate(2px, 2px); box-shadow: none !important; }

.ff-footer { padding: 64px 48px; font-family: Outfit, system-ui, sans-serif; }
.ff-inner { max-width: 1100px; margin: 0 auto; border-radius: 24px; padding: 48px 64px; display: flex; justify-content: space-between; align-items: center; gap: 24px; color: #fff; }
.ff-left { text-align: left; }
.ff-brand-logo { height: 48px; object-fit: contain; margin-bottom: 12px; }
.ff-brand-text { font-size: 2rem; font-weight: 900; margin: 0 0 8px; letter-spacing: -0.04em; }
.ff-text { margin: 0 0 16px; font-size: 1.1rem; font-weight: 500; opacity: 0.9; }
.ff-copy { margin: 0; font-size: 0.9rem; opacity: 0.6; }
.ff-socials { display: flex; gap: 16px; }
.ff-soc { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; transition: transform 0.2s; text-decoration: none; }
.ff-soc:hover { transform: scale(1.1) rotate(5deg); }

@media (max-width: 768px) {
  .fc-section { padding: 40px 20px; }
  
  .fi-section { padding: 40px 20px; }
  .fi-grid { grid-template-columns: 1fr; }
  .fi-card { flex-direction: column; }
  .fi-img-wrap { width: 100%; height: 200px; border-right: none; border-bottom: 4px solid #2d3436; }
  
  .ff-footer { padding: 40px 20px; }
  .ff-inner { flex-direction: column; padding: 32px 24px; text-align: center; }
  .ff-left { text-align: center; }
}

/* Make Navbar */
.mkn-nav { padding: 20px 48px; display: flex; align-items: center; justify-content: space-between; font-family: system-ui, sans-serif; }
.mkn-brand { font-size: 1.5rem; font-weight: 900; display: flex; align-items: center; gap: 8px; }
.mkn-logo { width: 24px; height: 24px; border-radius: 50%; }
.mkn-links { display: flex; gap: 32px; }
.mkn-link { color: inherit; text-decoration: none; font-weight: 500; font-size: 0.95rem; opacity: 0.8; transition: opacity 0.2s; }
.mkn-link:hover { opacity: 1; }
.mkn-actions { display: flex; gap: 16px; align-items: center; }
.mkn-login { color: inherit; text-decoration: none; font-weight: 600; font-size: 0.95rem; }
.mkn-btn { padding: 10px 20px; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: 0.95rem; }
@media (max-width: 768px) { .mkn-links { display: none; } }

/* Make Hero */
.mkh-sec { padding: 80px 48px; position: relative; overflow: hidden; min-height: 600px; display: flex; align-items: center; justify-content: center; font-family: system-ui, sans-serif; }
.mkh-glow { position: absolute; top: 10%; left: 50%; transform: translateX(-50%); width: 60%; height: 400px; filter: blur(60px); pointer-events: none; }
.mkh-inner { max-width: 1000px; margin: 0 auto; text-align: center; position: relative; z-index: 1; }
.mkh-h1 { font-size: clamp(3rem, 6vw, 5rem); font-weight: 900; line-height: 1.1; letter-spacing: -0.03em; margin-bottom: 24px; margin-top: 0; }
.mkh-desc { font-size: 1.25rem; color: #94a3b8; max-width: 700px; margin: 0 auto 40px; line-height: 1.6; }
.mkh-btns { display: flex; gap: 16px; justify-content: center; margin-bottom: 64px; }
.mkh-btn-1 { color: #fff; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 1.1rem; }
.mkh-btn-2 { background: rgba(255,255,255,0.1); color: #fff; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 1.1rem; border: 1px solid rgba(255,255,255,0.2); }
.mkh-img-wrap { position: relative; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1); overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
.mkh-browser-bar { position: absolute; top: 0; left: 0; right: 0; height: 40px; background: rgba(255,255,255,0.05); display: flex; align-items: center; padding: 0 16px; gap: 8px; }
.mkh-dot { width: 12px; height: 12px; border-radius: 50%; }
.mkh-img { width: 100%; display: block; margin-top: 40px; }
@media (max-width: 768px) { .mkh-sec { padding: 40px 20px; } .mkh-btns { flex-direction: column; } }

/* Make Features */
.mf-sec { padding: 96px 48px; font-family: system-ui, sans-serif; }
.mf-inner { max-width: 1200px; margin: 0 auto; }
.mf-h2 { font-size: clamp(2rem, 4vw, 3rem); font-weight: 800; text-align: center; margin-bottom: 64px; letter-spacing: -0.02em; margin-top: 0; }
.mf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 32px; }
.mf-card { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.05); border-radius: 24px; padding: 40px 32px; transition: transform 0.2s; cursor: pointer; }
.mf-card:hover { transform: translateY(-4px); }
.mf-icon { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; margin-bottom: 24px; }
.mf-title { font-size: 1.4rem; font-weight: 700; margin-bottom: 16px; margin-top: 0; }
.mf-desc { color: #94a3b8; font-size: 1.1rem; line-height: 1.6; margin: 0; }

/* Make Integrations */
.mi-sec { padding: 96px 48px; font-family: system-ui, sans-serif; position: relative; overflow: hidden; }
.mi-glow { position: absolute; right: -10%; bottom: -10%; width: 500px; height: 500px; filter: blur(60px); pointer-events: none; }
.mi-inner { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
.mi-h2 { font-size: clamp(2.5rem, 4vw, 3.5rem); font-weight: 800; text-align: center; margin-bottom: 48px; letter-spacing: -0.02em; margin-top: 0; }
.mi-grid { display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; max-width: 800px; margin-bottom: 56px; }
.mi-icon { width: 80px; height: 80px; border-radius: 20px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: bold; color: #fff; box-shadow: 0 10px 25px rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.2); }
.mi-cta { text-decoration: none; font-weight: 700; font-size: 1.2rem; display: inline-flex; align-items: center; gap: 8px; }
.mi-cta span { font-size: 1.5rem; }

/* Make Pricing */
.mp-sec { padding: 96px 48px; font-family: system-ui, sans-serif; }
.mp-inner { max-width: 1200px; margin: 0 auto; }
.mp-h2 { font-size: clamp(2.5rem, 4vw, 3.5rem); font-weight: 800; text-align: center; margin-bottom: 64px; letter-spacing: -0.02em; margin-top: 0; }
.mp-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 32px; align-items: center; }
.mp-card { border: 1px solid; border-radius: 24px; padding: 48px 32px; position: relative; }
.mp-popular { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); color: #fff; padding: 4px 16px; border-radius: 999px; font-size: 0.8rem; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
.mp-name { font-size: 1.5rem; font-weight: 600; margin: 0 0 8px; }
.mp-desc { color: #94a3b8; font-size: 1rem; margin: 0 0 32px; }
.mp-price { font-size: 3rem; font-weight: 900; margin-bottom: 32px; display: flex; align-items: baseline; gap: 4px; }
.mp-price span { font-size: 1rem; color: #94a3b8; font-weight: 500; }
.mp-btn { width: 100%; padding: 16px; border-radius: 12px; border: none; color: #fff; font-weight: 700; font-size: 1rem; cursor: pointer; margin-bottom: 32px; }
.mp-feats { display: flex; flex-direction: column; gap: 16px; }
.mp-feat { display: flex; align-items: center; gap: 12px; color: #cbd5e1; font-size: 0.95rem; }
.mp-check { width: 20px; height: 20px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.7rem; font-weight: bold; }

/* Make Footer */
.mft-sec { padding: 64px 48px; font-family: system-ui, sans-serif; border-top: 1px solid rgba(255,255,255,0.05); }
.mft-inner { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 24px; }
.mft-brand { font-size: 1.8rem; font-weight: 900; color: #fff; display: flex; align-items: center; gap: 12px; }
.mft-logo { width: 32px; height: 32px; border-radius: 50%; }
.mft-text { font-size: 1.1rem; margin: 0; text-align: center; }
.mft-copy { font-size: 0.9rem; opacity: 0.6; margin: 24px 0 0; }

@media (max-width: 768px) {
  .mf-sec, .mi-sec, .mp-sec, .mft-sec { padding: 64px 24px; }
  .mp-card { transform: none !important; }
}
`

const BASE_JS = `// Generated by SiteForge
document.addEventListener('DOMContentLoaded', function() {

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(e) {
      var href = this.getAttribute('href');
      if (href === '#') return;
      e.preventDefault();
      var id = href.substring(1);
      var target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Standard mobile hamburger menu
  var hamburger = document.querySelector('.nav-hamburger');
  var mobileMenu = document.querySelector('.nav-mobile-menu');
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', function() {
      var isOpen = mobileMenu.classList.toggle('open');
      hamburger.textContent = isOpen ? '\\u2715' : '\\u2630';
    });
    mobileMenu.querySelectorAll('a').forEach(function(a) {
      a.addEventListener('click', function() {
        mobileMenu.classList.remove('open');
        hamburger.textContent = '\\u2630';
      });
    });
  }

  // Active nav link highlighting
  var allNavLinks = document.querySelectorAll('.nav-links a, .nav-mobile-menu a');
  allNavLinks.forEach(function(link) {
    link.addEventListener('click', function() {
      var href = this.getAttribute('href');
      document.querySelectorAll('.nav-links a, .nav-mobile-menu a').forEach(function(a) {
        a.classList.remove('active');
        if (a.getAttribute('href') === href) a.classList.add('active');
      });
    });
  });

  // Contact form
  var form = document.querySelector('.contact-form');
  if (form) {
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      alert('Thank you for your message!');
      form.reset();
    });
  }

});

  // SoleMate navbar active link — highlight based on current page filename
  (function() {
    var currentFile = window.location.pathname.split('/').pop() || 'index.html';
    if (!currentFile || currentFile === '') currentFile = 'index.html';
    document.querySelectorAll('.smn-link[data-smn-href]').forEach(function(link) {
      var href = link.getAttribute('data-smn-href') || '';
      var isHome = currentFile === 'index.html' && (href === '#' || href === '/' || href === 'index.html');
      var isMatch = href !== '#' && href !== '' && href !== '/' && currentFile === href;
      if (isHome || isMatch) { link.style.borderBottom = '2px solid currentColor'; }
    });
  })();

// ── Sidebar nav functions ──────────────────────────────────────────────────
function sbOpenMobile() {
  var nav = document.querySelector('.sb-nav, .sbt-nav');
  var backdrop = document.getElementById('sbBackdrop');
  if (nav) nav.classList.add('mobile-open');
  if (backdrop) backdrop.classList.add('active');
}

function sbCloseMobile() {
  var nav = document.querySelector('.sb-nav, .sbt-nav');
  var backdrop = document.getElementById('sbBackdrop');
  if (nav) nav.classList.remove('mobile-open');
  if (backdrop) backdrop.classList.remove('active');
}

// ── Puzzle navbar mobile menu ──────────────────────────────────────────────
function pzlToggleMenu() {
  var menu = document.getElementById('pzlMobileMenu');
  if (menu) menu.classList.toggle('open');
}

// ── Trend navbar mobile menu ───────────────────────────────────────────────

function wzToggleMenu() {
  var menu = document.getElementById('wzMobileMenu');
  if (menu) menu.classList.toggle('open');
}
function trendToggleMenu() {
  var menu = document.getElementById('trendMobileMenu');
  if (menu) menu.classList.toggle('open');
}

function sbToggleCollapse() {
  var nav = document.getElementById('sbNav');
  if (!nav) return;
  var isCollapsed = nav.classList.toggle('collapsed');
  var btn = document.getElementById('sbCollapseBtn');
  if (btn) {
    btn.innerHTML = isCollapsed
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="16" height="16"><line x1="18" x2="6" y1="6" y2="18"/><line x1="6" x2="18" y1="6" y2="18"/></svg>';
  }
}

// ── Smart Home Dashboard ───────────────────────────────────────────────────
(function () {
  var tvOn = true, playing = true, gpOn = false, dragging = false;
  function shdTvToggle() {
    tvOn = !tvOn;
    var card = document.getElementById('shd-tv');
    var toggle = document.getElementById('shd-tv-toggle');
    var status = document.getElementById('shd-tv-status');
    if (!card) return;
    var tvDot = toggle ? toggle.querySelector('.shd-toggle-dot') : null;
    if (card.dataset.accent && card.dataset.dark) {
      card.style.background = tvOn ? card.dataset.accent : 'rgba(255,255,255,0.05)';
      card.style.color = tvOn ? card.dataset.dark : '#ffffff';
      card.style.border = tvOn ? 'none' : '1px solid rgba(255,255,255,0.1)';
    }
    if (toggle) toggle.className = 'shd-toggle ' + (tvOn ? 'on' : 'off');
    if (tvDot) tvDot.style.background = tvOn ? (card.dataset.dark || '#2a2624') : '#fff';
    if (status) status.textContent = tvOn ? 'On' : 'Off';
  }
  function shdPlayToggle() {
    playing = !playing;
    var icon = document.getElementById('shd-play-icon');
    if (icon) icon.innerHTML = playing
      ? '<polygon points="5 3 19 12 5 21 5 3"/>'
      : '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
  }
  function shdGpToggle() {
    gpOn = !gpOn;
    var toggle = document.getElementById('shd-gp-toggle');
    var status = document.getElementById('shd-gp-status');
    if (toggle) toggle.className = 'shd-toggle ' + (gpOn ? 'on' : 'off');
    if (status) status.textContent = gpOn ? 'On' : 'Off';
  }
  window.shdTvToggle = shdTvToggle;
  window.shdPlayToggle = shdPlayToggle;
  window.shdGpToggle = shdGpToggle;
  var lCard = document.getElementById('shd-light-card');
  if (lCard) {
    var lFill = document.getElementById('shd-light-fill');
    var lVal  = document.getElementById('shd-light-val');
    function updateLight(y) {
      var rect = lCard.getBoundingClientRect();
      var pct = Math.max(0, Math.min(100, Math.round((1 - (y - rect.top) / rect.height) * 100)));
      if (lFill) lFill.style.height = pct + '%';
      if (lVal)  lVal.textContent  = pct + '%';
    }
    lCard.addEventListener('mousedown', function(e) { dragging = true; updateLight(e.clientY); });
    lCard.addEventListener('touchstart', function(e) { dragging = true; updateLight(e.touches[0].clientY); }, { passive: true });
    window.addEventListener('mousemove', function(e) { if (dragging) updateLight(e.clientY); });
    window.addEventListener('touchmove', function(e) { if (dragging) updateLight(e.touches[0].clientY); }, { passive: true });
    window.addEventListener('mouseup',   function() { dragging = false; });
    window.addEventListener('touchend',  function() { dragging = false; });
  }
})();
`

export function generatePageHTML(page, allPages, theme) {
  const firstEl = page.elements[0]
  const isSidebarPage = firstEl?.type === 'navbar' &&
    ['sidebar', 'sidebar-tabs'].includes(firstEl?.props?.navTemplate)

  if (isSidebarPage) {
    return generateSidebarPageHTML(page, allPages, firstEl, page.elements.slice(1), theme)
  }

  // Standard page
  const elementsHTML = page.elements
    .map((el, i) => generateElementHTML(el, i))
    .join('\n\n')

  return `<!DOCTYPE html>
<html lang="${escHtml((theme && theme.site && theme.site.lang) || 'en')}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${seoHead(page, allPages, theme, page.name)}
  <link rel="stylesheet" href="styles.css" />
  ${page.elements.some(e => ['trusted-brands', 'skyline-hero'].includes(e.type)) ? '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />' : ''}
  ${page.elements.some(e => ['skyline-hero', 'lumora-navbar', 'lumora-hero', 'lumora-story', 'lumora-products'].includes(e.type)) ? '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..900;1,400..900&family=Plus+Jakarta+Sans:ital,wght@0,200..800;1,200..800&display=swap" rel="stylesheet">' : ''}
  ${page.elements.some(e => ['veluno-navbar', 'veluno-hero', 'winzy-navbar', 'winzy-hero'].includes(e.type)) ? '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400;500;600;700&display=swap" rel="stylesheet">' : ''}
  <style>${BASE_CSS}</style>
</head>
<body${page.canvasBg ? ` style="background-color:${page.canvasBg}"` : ''}>

${elementsHTML}

  <script src="script.js"></script>
  <script>${BASE_JS}</script>
</body>
</html>`
}

export { BASE_CSS, BASE_JS, slugify }
