/*
 * Ready-made sections for small businesses: hero, services, about, facts, reviews, team, gallery,
 * prices, questions, call to action, contact and footer. Each one is self-contained: its fields,
 * its sample words (clear placeholders, never made-up claims), its styles and its HTML.
 */
import { esc, lines, href, waLink, telLink, photo, icon, ICON, ICON_NAMES, accentVar, PH_CSS } from './kit'

export const BASE_CSS = `.sfb{--sfb-a:#2f5bea;font-family:inherit;color:#0f172a;line-height:1.6;-webkit-font-smoothing:antialiased}
.sfb *,.sfb *::before,.sfb *::after{box-sizing:border-box}
.sfb h2,.sfb h3,.sfb p{margin:0}
.sfb .sfb-in{max-width:1140px;margin:0 auto;padding:0 24px}
.sfb .sfb-eyebrow{display:inline-block;font-size:.78rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--sfb-a);margin-bottom:12px}
.sfb .sfb-h2{font-size:clamp(1.8rem,3.6vw,2.6rem);line-height:1.15;font-weight:800;letter-spacing:-.02em}
.sfb .sfb-lead{color:#475569;font-size:1.05rem;margin-top:14px;max-width:620px}
.sfb .sfb-head{text-align:center;margin:0 auto 48px;max-width:720px}.sfb .sfb-head .sfb-lead{margin-left:auto;margin-right:auto}
.sfb .sfb-btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:13px 22px;border-radius:12px;font-weight:700;font-size:.98rem;text-decoration:none;border:2px solid transparent;transition:transform .15s,box-shadow .15s,background .15s;cursor:pointer;line-height:1.2}
.sfb .sfb-btn svg{width:19px;height:19px;flex-shrink:0}
.sfb .sfb-btn:hover{transform:translateY(-1px)}
.sfb .sfb-btn-a{background:var(--sfb-a);color:#fff;box-shadow:0 8px 20px -8px var(--sfb-a)}
.sfb .sfb-btn-wa{background:#25d366;color:#fff;box-shadow:0 8px 20px -8px #25d366}
.sfb .sfb-btn-ghost{background:#fff;color:#0f172a;border-color:#e2e8f0}
${PH_CSS}`

const text = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra })
const area = (key, label, extra = {}) => ({ key, label, type: 'textarea', ...extra })
const img = (key, label) => ({ key, label, type: 'image' })
const accent = { key: 'accent', label: 'Accent colour', type: 'color' }
const iconPick = { key: 'icon', label: 'Icon', type: 'select', options: ICON_NAMES }

// ───────────────────────────────────────── Hero
const hero = {
  type: 'sf-hero-local', group: 'Heroes', label: 'Business hero with WhatsApp',
  description: 'Headline, a short line, WhatsApp and call buttons, and a photo',
  fields: [
    text('eyebrow', 'Small line above'), area('title', 'Headline'), area('text', 'Short description'),
    text('whatsapp', 'WhatsApp number (with country code)'), text('waText', 'WhatsApp message they start with'),
    text('waLabel', 'WhatsApp button text'), text('phone', 'Phone number for the call button'), text('callLabel', 'Call button text'),
    img('image', 'Photo'), { key: 'points', label: 'Three short points', type: 'list', item: [text('text', 'Point')], max: 4 }, accent,
  ],
  defaults: {
    eyebrow: 'Your town · Since 2020', title: 'Fresh cakes,\nmade to order', text: 'Say in one or two lines what you make or do, and who it is for.',
    whatsapp: '919800000000', waText: 'Hi! I saw your website and would like to know more.', waLabel: 'Order on WhatsApp',
    phone: '+91 98000 00000', callLabel: 'Call us', image: '', points: [{ text: 'Point one' }, { text: 'Point two' }, { text: 'Point three' }], accent: '#e8590c',
  },
  css: `.sfb-hero{background:radial-gradient(1200px 500px at 85% -10%,color-mix(in srgb,var(--sfb-a) 14%,#fff),#fff 60%);padding:88px 0 80px}
.sfb-hero .sfb-in{display:grid;grid-template-columns:1.05fr .95fr;gap:56px;align-items:center}
.sfb-hero h1{font-size:clamp(2.3rem,5.4vw,4rem);line-height:1.05;letter-spacing:-.03em;font-weight:800;margin:0}
.sfb-hero .sfb-lead{font-size:1.12rem;margin-top:20px}
.sfb-hero-btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.sfb-hero-pts{display:flex;flex-wrap:wrap;gap:10px 22px;margin:28px 0 0;padding:0;list-style:none;color:#334155;font-weight:600;font-size:.95rem}
.sfb-hero-pts li{display:flex;align-items:center;gap:8px}.sfb-hero-pts svg{width:18px;height:18px;color:var(--sfb-a)}
.sfb-hero-img{width:100%;aspect-ratio:4/4.4;object-fit:cover;border-radius:28px;box-shadow:0 30px 60px -30px rgba(15,23,42,.45);display:block}
@media(max-width:860px){.sfb-hero{padding:56px 0}.sfb-hero .sfb-in{grid-template-columns:1fr;gap:36px}.sfb-hero-img{aspect-ratio:4/3}}`,
  html: (p) => `<section class="sfb sfb-hero" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div>
    ${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}
    <h1>${lines(p.title)}</h1>
    ${p.text ? `<p class="sfb-lead">${lines(p.text)}</p>` : ''}
    <div class="sfb-hero-btns">
      ${p.whatsapp ? `<a class="sfb-btn sfb-btn-wa" href="${waLink(p.whatsapp, p.waText)}" target="_blank" rel="noopener">${ICON.whatsapp}${esc(p.waLabel || 'WhatsApp us')}</a>` : ''}
      ${p.phone ? `<a class="sfb-btn sfb-btn-ghost" href="${telLink(p.phone)}">${ICON.phone}${esc(p.callLabel || 'Call us')}</a>` : ''}
    </div>
    ${(p.points || []).filter((x) => x.text).length ? `<ul class="sfb-hero-pts">${p.points.filter((x) => x.text).map((x) => `<li>${ICON.check}${esc(x.text)}</li>`).join('')}</ul>` : ''}
  </div>
  ${photo(p.image, p.title, 'sfb-hero-img', 'Add your best photo')}
</div></section>`,
}

// ───────────────────────────────────────── Services
const services = {
  type: 'sf-services', group: 'About & features', label: 'Services, 6 cards',
  description: 'What you offer, each with an icon, a line and an optional price',
  fields: [
    text('eyebrow', 'Small line above'), text('title', 'Heading'), area('intro', 'Intro'),
    { key: 'items', label: 'Services', type: 'list', item: [iconPick, text('title', 'Name'), area('text', 'One line'), text('price', 'Price (optional)')], max: 12 }, accent,
  ],
  defaults: {
    eyebrow: 'What we do', title: 'Our services', intro: 'A short line about what you offer and who it helps.',
    items: [
      { icon: 'spark', title: 'Service one', text: 'One line about this service and why people choose it.', price: '' },
      { icon: 'heart', title: 'Service two', text: 'One line about this service and why people choose it.', price: '' },
      { icon: 'star', title: 'Service three', text: 'One line about this service and why people choose it.', price: '' },
      { icon: 'truck', title: 'Service four', text: 'One line about this service and why people choose it.', price: '' },
      { icon: 'shield', title: 'Service five', text: 'One line about this service and why people choose it.', price: '' },
      { icon: 'leaf', title: 'Service six', text: 'One line about this service and why people choose it.', price: '' },
    ],
    accent: '#2f5bea',
  },
  css: `.sfb-svc{padding:88px 0;background:#f8fafc}
.sfb-svc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.sfb-svc-card{background:#fff;border:1px solid #e9eef5;border-radius:20px;padding:28px;transition:box-shadow .2s,transform .2s}
.sfb-svc-card:hover{box-shadow:0 18px 40px -24px rgba(15,23,42,.35);transform:translateY(-2px)}
.sfb-svc-ic{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--sfb-a) 12%,#fff);color:var(--sfb-a);margin-bottom:18px}
.sfb-svc-ic svg{width:24px;height:24px}
.sfb-svc-card h3{font-size:1.15rem;font-weight:750;margin-bottom:6px}
.sfb-svc-card p{color:#64748b;font-size:.96rem}
.sfb-svc-price{display:inline-block;margin-top:14px;font-weight:800;color:var(--sfb-a)}
@media(max-width:900px){.sfb-svc-grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:600px){.sfb-svc{padding:60px 0}.sfb-svc-grid{grid-template-columns:1fr}}`,
  html: (p) => `<section class="sfb sfb-svc" id="services" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-head">${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2>${p.intro ? `<p class="sfb-lead">${lines(p.intro)}</p>` : ''}</div>
  <div class="sfb-svc-grid">${(p.items || []).map((s) => `<div class="sfb-svc-card"><div class="sfb-svc-ic">${icon(s.icon)}</div><h3>${esc(s.title)}</h3><p>${lines(s.text)}</p>${s.price ? `<span class="sfb-svc-price">${esc(s.price)}</span>` : ''}</div>`).join('')}</div>
</div></section>`,
}

// ───────────────────────────────────────── About
const about = {
  type: 'sf-about', group: 'About & features', label: 'About us with photo',
  description: 'Your story beside a photo, with a few points and a button',
  fields: [
    img('image', 'Photo'), text('eyebrow', 'Small line above'), text('title', 'Heading'), area('text', 'Your story'),
    { key: 'points', label: 'Points', type: 'list', item: [text('text', 'Point')], max: 6 },
    text('btnText', 'Button text'), text('btnLink', 'Button link'), accent,
  ],
  defaults: {
    image: '', eyebrow: 'About us', title: 'A small team that cares',
    text: 'Tell people how you started, what you care about and what makes you different. Two or three short lines are enough.',
    points: [{ text: 'What makes you different' }, { text: 'Something customers love' }, { text: 'Where you are or who you serve' }],
    btnText: 'Get in touch', btnLink: '#contact', accent: '#0f766e',
  },
  css: `.sfb-about{padding:88px 0}
.sfb-about .sfb-in{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center}
.sfb-about-img{width:100%;aspect-ratio:5/6;object-fit:cover;border-radius:26px;display:block}
.sfb-about .sfb-lead{max-width:none}
.sfb-about ul{list-style:none;margin:24px 0 0;padding:0;display:grid;gap:12px}
.sfb-about li{display:flex;gap:12px;align-items:flex-start;font-weight:600;color:#1e293b}
.sfb-about li svg{width:22px;height:22px;flex-shrink:0;padding:3px;border-radius:50%;background:var(--sfb-a);color:#fff;margin-top:1px}
.sfb-about .sfb-btn{margin-top:30px}
@media(max-width:860px){.sfb-about{padding:60px 0}.sfb-about .sfb-in{grid-template-columns:1fr;gap:32px}.sfb-about-img{aspect-ratio:4/3}}`,
  html: (p) => `<section class="sfb sfb-about" id="about" style="${accentVar(p.accent)}"><div class="sfb-in">
  ${photo(p.image, p.title, 'sfb-about-img', 'Add a photo of you or your place')}
  <div>
    ${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2>
    ${p.text ? `<p class="sfb-lead">${lines(p.text)}</p>` : ''}
    ${(p.points || []).filter((x) => x.text).length ? `<ul>${p.points.filter((x) => x.text).map((x) => `<li>${ICON.check}<span>${esc(x.text)}</span></li>`).join('')}</ul>` : ''}
    ${p.btnText ? `<a class="sfb-btn sfb-btn-a" href="${href(p.btnLink)}">${esc(p.btnText)}${ICON.arrow}</a>` : ''}
  </div>
</div></section>`,
}

// ───────────────────────────────────────── Facts
const facts = {
  type: 'sf-facts', group: 'About & features', label: 'Quick facts band',
  description: 'Four short facts in a dark band',
  fields: [{ key: 'items', label: 'Facts', type: 'list', item: [text('value', 'Big text'), text('label', 'Small text')], max: 6 }, accent],
  defaults: {
    items: [{ value: 'Since 2020', label: 'Started' }, { value: 'Your town', label: 'Based in' }, { value: '7 days', label: 'Open' }, { value: 'WhatsApp', label: 'Order on' }],
    accent: '#a5b4fc',
  },
  css: `.sfb-facts{background:#0f172a;color:#fff;padding:48px 0}
.sfb-facts-grid{display:grid;grid-template-columns:repeat(var(--n,4),1fr);gap:24px;text-align:center}
.sfb-facts b{display:block;font-size:clamp(1.5rem,3vw,2.1rem);font-weight:800;letter-spacing:-.02em;color:var(--sfb-a)}
.sfb-facts span{color:#94a3b8;font-size:.92rem;font-weight:600}
@media(max-width:700px){.sfb-facts-grid{grid-template-columns:repeat(2,1fr);gap:28px 16px}}`,
  html: (p) => `<section class="sfb sfb-facts" style="${accentVar(p.accent)}"><div class="sfb-in"><div class="sfb-facts-grid" style="--n:${Math.max(1, Math.min(6, (p.items || []).length))}">
  ${(p.items || []).map((f) => `<div><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div>`).join('')}
</div></div></section>`,
}

// ───────────────────────────────────────── Testimonials
const reviews = {
  type: 'sf-testimonials', group: 'People', label: 'What customers say',
  description: 'Three customer quotes; add real ones from your customers',
  fields: [text('eyebrow', 'Small line above'), text('title', 'Heading'),
    { key: 'items', label: 'Quotes', type: 'list', item: [area('quote', 'What they said'), text('name', 'Name'), text('detail', 'City, or what they bought')], max: 9 }, accent],
  defaults: {
    eyebrow: 'Kind words', title: 'What our customers say',
    items: [
      { quote: 'Paste a real message from a happy customer here. A WhatsApp message or a Google review works well.', name: 'Customer name', detail: 'Their city' },
      { quote: 'Add a second real quote. Short and specific is best: what they bought and what they liked.', name: 'Customer name', detail: 'What they bought' },
      { quote: 'Add a third quote, or remove this card if you only have two.', name: 'Customer name', detail: 'Their city' },
    ],
    accent: '#d97706',
  },
  css: `.sfb-rev{padding:88px 0;background:#fffbf5}
.sfb-rev-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.sfb-rev-card{background:#fff;border-radius:20px;padding:28px;border:1px solid #f1e7d8;display:flex;flex-direction:column;gap:18px}
.sfb-rev-card>svg{width:30px;height:30px;color:var(--sfb-a)}
.sfb-rev-card p{color:#334155;font-size:1rem;flex:1}
.sfb-rev-who{display:flex;align-items:center;gap:12px}
.sfb-rev-av{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:800;color:#fff;background:var(--sfb-a)}
.sfb-rev-who b{display:block;font-size:.95rem}.sfb-rev-who span{color:#94a3b8;font-size:.85rem}
@media(max-width:900px){.sfb-rev-grid{grid-template-columns:1fr}.sfb-rev{padding:60px 0}}`,
  html: (p) => `<section class="sfb sfb-rev" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-head">${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2></div>
  <div class="sfb-rev-grid">${(p.items || []).map((r) => `<figure class="sfb-rev-card" style="margin:0">${ICON.quote}<p>${lines(r.quote)}</p><figcaption class="sfb-rev-who"><span class="sfb-rev-av">${esc((r.name || '?').trim().charAt(0).toUpperCase())}</span><div><b>${esc(r.name)}</b><span>${esc(r.detail)}</span></div></figcaption></figure>`).join('')}</div>
</div></section>`,
}

// ───────────────────────────────────────── Team
const team = {
  type: 'sf-team', group: 'People', label: 'Meet the team',
  description: 'Photos, names and roles',
  fields: [text('eyebrow', 'Small line above'), text('title', 'Heading'), area('intro', 'Intro'),
    { key: 'items', label: 'People', type: 'list', item: [img('photo', 'Photo'), text('name', 'Name'), text('role', 'Role')], max: 12 }, accent],
  defaults: {
    eyebrow: 'Our team', title: 'The people behind it', intro: 'A line about your team.',
    items: [{ photo: '', name: 'Name', role: 'Founder' }, { photo: '', name: 'Name', role: 'Role' }, { photo: '', name: 'Name', role: 'Role' }, { photo: '', name: 'Name', role: 'Role' }],
    accent: '#7c3aed',
  },
  css: `.sfb-team{padding:88px 0}
.sfb-team-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:22px}
.sfb-team-p{text-align:center}
.sfb-team-img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:22px;display:block;margin-bottom:14px}
.sfb-team-p b{display:block;font-size:1.05rem}.sfb-team-p span{color:var(--sfb-a);font-weight:600;font-size:.9rem}
@media(max-width:900px){.sfb-team-grid{grid-template-columns:repeat(2,1fr)}.sfb-team{padding:60px 0}}`,
  html: (p) => `<section class="sfb sfb-team" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-head">${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2>${p.intro ? `<p class="sfb-lead">${lines(p.intro)}</p>` : ''}</div>
  <div class="sfb-team-grid">${(p.items || []).map((m) => `<div class="sfb-team-p">${photo(m.photo, m.name, 'sfb-team-img', 'Photo')}<b>${esc(m.name)}</b><span>${esc(m.role)}</span></div>`).join('')}</div>
</div></section>`,
}

// ───────────────────────────────────────── Gallery
const gallery = {
  type: 'sf-gallery', group: 'Portfolio', label: 'Photo gallery',
  description: 'Six photos in a tidy grid, with optional captions',
  fields: [text('eyebrow', 'Small line above'), text('title', 'Heading'),
    { key: 'items', label: 'Photos', type: 'list', item: [img('image', 'Photo'), text('caption', 'Caption (optional)')], max: 18 }, accent],
  defaults: {
    eyebrow: 'Our work', title: 'Gallery',
    items: Array.from({ length: 6 }, () => ({ image: '', caption: '' })), accent: '#2f5bea',
  },
  css: `.sfb-gal{padding:88px 0}
.sfb-gal-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:240px;gap:14px;grid-auto-flow:dense}
.sfb-gal-grid figure{margin:0;position:relative;border-radius:18px;overflow:hidden}
.sfb-gal-grid figure:nth-child(6n+1),.sfb-gal-grid figure:nth-child(6n){grid-column:span 2}
.sfb-gal-img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}
.sfb-gal-grid figure:hover .sfb-gal-img{transform:scale(1.04)}
.sfb-gal-grid figcaption{position:absolute;left:12px;bottom:12px;background:rgba(15,23,42,.72);color:#fff;font-size:.82rem;font-weight:600;padding:6px 10px;border-radius:9px}
@media(max-width:700px){.sfb-gal-grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:160px}.sfb-gal{padding:60px 0}}`,
  html: (p) => `<section class="sfb sfb-gal" id="gallery" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-head">${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2></div>
  <div class="sfb-gal-grid">${(p.items || []).map((g, i) => `<figure>${photo(g.image, g.caption || `Photo ${i + 1}`, 'sfb-gal-img', 'Photo')}${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ''}</figure>`).join('')}</div>
</div></section>`,
}

// ───────────────────────────────────────── Prices
const pricing = {
  type: 'sf-pricing', group: 'Shop', label: 'Price list, 3 packages',
  description: 'Packages with a price, what is included and a button',
  fields: [text('eyebrow', 'Small line above'), text('title', 'Heading'), area('intro', 'Intro'),
    { key: 'items', label: 'Packages', type: 'list', max: 4, item: [text('name', 'Name'), text('price', 'Price'), text('per', 'Per (e.g. / month, / person)'), area('features', 'What is included (one per line)'), text('btnText', 'Button text'), text('btnLink', 'Button link'), { key: 'featured', label: 'Highlight this one', type: 'select', options: ['no', 'yes'] }] },
    text('note', 'Small note under the prices'), accent],
  defaults: {
    eyebrow: 'Prices', title: 'Simple prices', intro: 'Say what is included and how people can book.',
    items: [
      { name: 'Basic', price: '₹999', per: '', features: 'What is included\nSomething else included\nOne more thing', btnText: 'Choose Basic', btnLink: '#contact', featured: 'no' },
      { name: 'Standard', price: '₹1,999', per: '', features: 'Everything in Basic\nWhat else is included\nOne more thing', btnText: 'Choose Standard', btnLink: '#contact', featured: 'yes' },
      { name: 'Premium', price: '₹3,999', per: '', features: 'Everything in Standard\nWhat else is included\nOne more thing', btnText: 'Choose Premium', btnLink: '#contact', featured: 'no' },
    ],
    note: 'Prices include taxes. Message us for a custom quote.', accent: '#2f5bea',
  },
  css: `.sfb-price{padding:88px 0;background:#f8fafc}
.sfb-price-grid{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:20px;align-items:stretch}
.sfb-price-card{background:#fff;border:1px solid #e2e8f0;border-radius:22px;padding:30px;display:flex;flex-direction:column}
.sfb-price-card.is-top{border:2px solid var(--sfb-a);box-shadow:0 24px 50px -28px var(--sfb-a);position:relative}
.sfb-price-card.is-top::before{content:'Most chosen';position:absolute;top:-13px;left:24px;background:var(--sfb-a);color:#fff;font-size:.72rem;font-weight:800;padding:4px 10px;border-radius:999px;letter-spacing:.04em}
.sfb-price-card h3{font-size:1.05rem;font-weight:700;color:#475569}
.sfb-price-amt{font-size:2.4rem;font-weight:800;letter-spacing:-.03em;margin:8px 0 18px}.sfb-price-amt small{font-size:.95rem;color:#94a3b8;font-weight:600;letter-spacing:0}
.sfb-price-card ul{list-style:none;margin:0 0 26px;padding:0;display:grid;gap:10px;flex:1}
.sfb-price-card li{display:flex;gap:10px;color:#334155;font-size:.96rem}.sfb-price-card li svg{width:18px;height:18px;color:var(--sfb-a);flex-shrink:0;margin-top:3px}
.sfb-price-card .sfb-btn{width:100%}
.sfb-price-note{text-align:center;color:#64748b;font-size:.9rem;margin-top:26px}
@media(max-width:900px){.sfb-price-grid{grid-template-columns:1fr}.sfb-price{padding:60px 0}}`,
  html: (p) => `<section class="sfb sfb-price" id="prices" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-head">${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2>${p.intro ? `<p class="sfb-lead">${lines(p.intro)}</p>` : ''}</div>
  <div class="sfb-price-grid" style="--n:${Math.max(1, Math.min(4, (p.items || []).length))}">${(p.items || []).map((k) => {
    const top = k.featured === 'yes'
    return `<div class="sfb-price-card${top ? ' is-top' : ''}"><h3>${esc(k.name)}</h3><div class="sfb-price-amt">${esc(k.price)}${k.per ? ` <small>${esc(k.per)}</small>` : ''}</div><ul>${String(k.features || '').split('\n').filter((x) => x.trim()).map((x) => `<li>${ICON.check}<span>${esc(x)}</span></li>`).join('')}</ul>${k.btnText ? `<a class="sfb-btn ${top ? 'sfb-btn-a' : 'sfb-btn-ghost'}" href="${href(k.btnLink)}">${esc(k.btnText)}</a>` : ''}</div>`
  }).join('')}</div>
  ${p.note ? `<p class="sfb-price-note">${esc(p.note)}</p>` : ''}
</div></section>`,
}

// ───────────────────────────────────────── Questions
const faq = {
  type: 'sf-faq', group: 'About & features', label: 'Questions and answers',
  description: 'Questions that open when tapped; good for Google too',
  fields: [text('eyebrow', 'Small line above'), text('title', 'Heading'),
    { key: 'items', label: 'Questions', type: 'list', item: [text('q', 'Question'), area('a', 'Answer')], max: 20 }, accent],
  defaults: {
    eyebrow: 'Questions', title: 'Good to know',
    items: [
      { q: 'How do I order or book?', a: 'Explain the steps, for example: message us on WhatsApp with what you need and the date.' },
      { q: 'Where are you, and do you deliver?', a: 'Add your address, or the areas you serve and any delivery charges.' },
      { q: 'When are you open?', a: 'Add your days and times.' },
      { q: 'How can I pay?', a: 'For example: UPI, cash or card.' },
    ],
    accent: '#2f5bea',
  },
  css: `.sfb-faq{padding:88px 0}.sfb-faq .sfb-in{max-width:820px}
.sfb-faq details{border:1px solid #e2e8f0;border-radius:16px;padding:0 22px;margin-bottom:12px;background:#fff;transition:box-shadow .2s}
.sfb-faq details[open]{box-shadow:0 14px 34px -24px rgba(15,23,42,.4)}
.sfb-faq summary{list-style:none;cursor:pointer;padding:20px 0;font-weight:700;font-size:1.05rem;display:flex;justify-content:space-between;gap:16px;align-items:center}
.sfb-faq summary::-webkit-details-marker{display:none}
.sfb-faq summary::after{content:'+';flex-shrink:0;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--sfb-a) 12%,#fff);color:var(--sfb-a);font-size:1.3rem;font-weight:500}
.sfb-faq details[open] summary::after{content:'–'}
.sfb-faq details p{color:#475569;padding:0 0 20px}
@media(max-width:600px){.sfb-faq{padding:60px 0}}`,
  html: (p) => `<section class="sfb sfb-faq" id="faq" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-head">${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2></div>
  ${(p.items || []).map((f, i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(f.q)}</summary><p>${lines(f.a)}</p></details>`).join('')}
</div></section>`,
}

// ───────────────────────────────────────── Call to action
const cta = {
  type: 'sf-cta', group: 'About & features', label: 'Call-to-action band',
  description: 'A bold band asking people to message or call',
  fields: [area('title', 'Heading'), area('text', 'Short line'), text('whatsapp', 'WhatsApp number'), text('waText', 'WhatsApp message they start with'),
    text('waLabel', 'WhatsApp button text'), text('btnText', 'Second button text'), text('btnLink', 'Second button link'), accent],
  defaults: {
    title: 'Ready when you are', text: 'Tell us what you need and we will reply quickly.', whatsapp: '919800000000',
    waText: 'Hi! I would like to know more.', waLabel: 'Message us on WhatsApp', btnText: 'See prices', btnLink: '#prices', accent: '#2f5bea',
  },
  css: `.sfb-cta{padding:40px 0 88px}
.sfb-cta-box{background:linear-gradient(135deg,var(--sfb-a),color-mix(in srgb,var(--sfb-a) 55%,#0f172a));color:#fff;border-radius:28px;padding:56px;display:flex;align-items:center;justify-content:space-between;gap:32px;flex-wrap:wrap}
.sfb-cta h2{font-size:clamp(1.7rem,3.4vw,2.4rem);font-weight:800;letter-spacing:-.02em;line-height:1.15}
.sfb-cta p{opacity:.85;margin-top:10px;font-size:1.05rem}
.sfb-cta-btns{display:flex;gap:12px;flex-wrap:wrap}
.sfb-cta .sfb-btn-ghost{background:rgba(255,255,255,.14);color:#fff;border-color:rgba(255,255,255,.35)}
@media(max-width:700px){.sfb-cta-box{padding:36px 26px}.sfb-cta{padding:24px 0 60px}}`,
  html: (p) => `<section class="sfb sfb-cta" style="${accentVar(p.accent)}"><div class="sfb-in"><div class="sfb-cta-box">
  <div><h2>${lines(p.title)}</h2>${p.text ? `<p>${lines(p.text)}</p>` : ''}</div>
  <div class="sfb-cta-btns">
    ${p.whatsapp ? `<a class="sfb-btn sfb-btn-wa" href="${waLink(p.whatsapp, p.waText)}" target="_blank" rel="noopener">${ICON.whatsapp}${esc(p.waLabel || 'WhatsApp us')}</a>` : ''}
    ${p.btnText ? `<a class="sfb-btn sfb-btn-ghost" href="${href(p.btnLink)}">${esc(p.btnText)}</a>` : ''}
  </div>
</div></div></section>`,
}

// ───────────────────────────────────────── Contact
const contact = {
  type: 'sf-contact', group: 'Contact', label: 'Contact, WhatsApp and map',
  description: 'WhatsApp, phone, email, address, opening hours and a map',
  fields: [text('eyebrow', 'Small line above'), text('title', 'Heading'), area('intro', 'Intro'),
    text('whatsapp', 'WhatsApp number (with country code)'), text('waText', 'WhatsApp message they start with'), text('phone', 'Phone'), text('email', 'Email'),
    area('address', 'Address'), area('hours', 'Opening hours (one line per day or group)'),
    { key: 'map', label: 'Show a map of the address', type: 'select', options: ['yes', 'no'] }, accent],
  defaults: {
    eyebrow: 'Contact', title: 'Come say hello', intro: 'Message us any time. We usually reply the same day.',
    whatsapp: '919800000000', waText: 'Hi! I found you on your website.', phone: '+91 98000 00000', email: 'hello@yourbusiness.in',
    address: 'Your shop name\nStreet, Area\nCity 682001', hours: 'Mon to Sat: 9 am – 8 pm\nSunday: closed', map: 'yes', accent: '#2f5bea',
  },
  css: `.sfb-contact{padding:88px 0;background:#f8fafc}
.sfb-contact .sfb-in{display:grid;grid-template-columns:1fr 1.1fr;gap:48px;align-items:start}
.sfb-contact-list{display:grid;gap:14px;margin-top:30px}
.sfb-contact-row{display:flex;gap:14px;align-items:flex-start;background:#fff;border:1px solid #e9eef5;border-radius:16px;padding:16px 18px;color:inherit;text-decoration:none}
a.sfb-contact-row:hover{border-color:var(--sfb-a)}
.sfb-contact-ic{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--sfb-a) 12%,#fff);color:var(--sfb-a);flex-shrink:0}
.sfb-contact-ic svg{width:21px;height:21px}.sfb-contact-ic.wa{background:#dcfce7;color:#16a34a}
.sfb-contact-row b{display:block;font-size:.8rem;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:.06em}
.sfb-contact-row span{font-weight:600;color:#0f172a}
.sfb-contact-map{width:100%;height:100%;min-height:440px;border:0;border-radius:24px;display:block;background:#e2e8f0}
@media(max-width:860px){.sfb-contact .sfb-in{grid-template-columns:1fr}.sfb-contact{padding:60px 0}.sfb-contact-map{min-height:300px}}`,
  html: (p) => {
    const row = (ic, label, value, link, cls = '') => value ? `<${link ? `a href="${link}"${link.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}` : 'div'} class="sfb-contact-row"><span class="sfb-contact-ic ${cls}">${ic}</span><div><b>${esc(label)}</b><span>${lines(value)}</span></div></${link ? 'a' : 'div'}>` : ''
    const mapQ = String(p.address || '').replace(/\n/g, ', ')
    return `<section class="sfb sfb-contact" id="contact" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div>
    ${p.eyebrow ? `<span class="sfb-eyebrow">${esc(p.eyebrow)}</span>` : ''}<h2 class="sfb-h2">${esc(p.title)}</h2>${p.intro ? `<p class="sfb-lead">${lines(p.intro)}</p>` : ''}
    <div class="sfb-contact-list">
      ${row(ICON.whatsapp, 'WhatsApp', p.whatsapp ? 'Chat with us' : '', waLink(p.whatsapp, p.waText), 'wa')}
      ${row(ICON.phone, 'Phone', p.phone, telLink(p.phone))}
      ${row(ICON.mail, 'Email', p.email, p.email ? `mailto:${esc(p.email)}` : '')}
      ${row(ICON.pin, 'Address', p.address, mapQ ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQ)}` : '')}
      ${row(ICON.clock, 'Opening hours', p.hours, '')}
    </div>
  </div>
  ${p.map !== 'no' && mapQ ? `<iframe class="sfb-contact-map" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(mapQ)}&output=embed"></iframe>` : '<div></div>'}
</div></section>`
  },
}

// ───────────────────────────────────────── Footer
const footer = {
  type: 'sf-footer', group: 'Footers', label: 'Business footer',
  description: 'Name, a line, contact details, links and social icons',
  fields: [text('name', 'Business name'), area('tagline', 'Short line'), text('phone', 'Phone'), text('email', 'Email'), area('address', 'Address'),
    { key: 'links', label: 'Links', type: 'list', item: [text('label', 'Text'), text('url', 'Link')], max: 8 },
    text('instagram', 'Instagram link'), text('facebook', 'Facebook link'), text('whatsapp', 'WhatsApp number'), text('copyright', 'Copyright line'), accent],
  defaults: {
    name: 'Your Business', tagline: 'One line about what you do and where.', phone: '+91 98000 00000', email: 'hello@yourbusiness.in', address: 'Street, Area, City',
    links: [{ label: 'Services', url: '#services' }, { label: 'Prices', url: '#prices' }, { label: 'Contact', url: '#contact' }],
    instagram: '', facebook: '', whatsapp: '919800000000', copyright: '© 2026 Your Business', accent: '#93c5fd',
  },
  css: `.sfb-foot{background:#0b1220;color:#cbd5e1;padding:64px 0 28px}
.sfb-foot-top{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:40px}
.sfb-foot h3{color:#fff;font-size:1.3rem;font-weight:800;margin-bottom:10px}
.sfb-foot h4{color:#fff;font-size:.78rem;letter-spacing:.1em;text-transform:uppercase;margin:0 0 14px}
.sfb-foot p,.sfb-foot a{color:#94a3b8;font-size:.95rem;text-decoration:none;line-height:1.8}
.sfb-foot a:hover{color:var(--sfb-a)}
.sfb-foot-links a{display:block}
.sfb-foot-social{display:flex;gap:10px;margin-top:18px}
.sfb-foot-social a{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);color:#e2e8f0}
.sfb-foot-social svg{width:18px;height:18px}
.sfb-foot-base{border-top:1px solid rgba(255,255,255,.08);margin-top:44px;padding-top:22px;font-size:.85rem;color:#64748b}
@media(max-width:760px){.sfb-foot-top{grid-template-columns:1fr;gap:28px}}`,
  html: (p) => `<footer class="sfb sfb-foot" style="${accentVar(p.accent)}"><div class="sfb-in">
  <div class="sfb-foot-top">
    <div><h3>${esc(p.name)}</h3>${p.tagline ? `<p>${lines(p.tagline)}</p>` : ''}
      <div class="sfb-foot-social">
        ${p.whatsapp ? `<a href="${waLink(p.whatsapp)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.whatsapp}</a>` : ''}
        ${p.instagram ? `<a href="${href(p.instagram)}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.instagram}</a>` : ''}
        ${p.facebook ? `<a href="${href(p.facebook)}" target="_blank" rel="noopener" aria-label="Facebook">${ICON.facebook}</a>` : ''}
      </div>
    </div>
    <div class="sfb-foot-links"><h4>Explore</h4>${(p.links || []).map((l) => `<a href="${href(l.url)}">${esc(l.label)}</a>`).join('')}</div>
    <div><h4>Contact</h4>${p.phone ? `<a href="${telLink(p.phone)}">${esc(p.phone)}</a><br />` : ''}${p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ''}${p.address ? `<p>${lines(p.address)}</p>` : ''}</div>
  </div>
  <div class="sfb-foot-base">${esc(p.copyright)}</div>
</div></footer>`,
}

// ───────────────────────────────────────── Navbar
const navbar = {
  type: 'sf-navbar', group: 'Navbars', label: 'Business navbar with WhatsApp',
  description: 'Name, links and a WhatsApp button; a menu button on phones',
  fields: [text('name', 'Business name'), img('logo', 'Logo (optional)'),
    { key: 'links', label: 'Links', type: 'list', item: [text('label', 'Text'), text('url', 'Link')], max: 7 },
    text('whatsapp', 'WhatsApp number'), text('waLabel', 'Button text'), { key: 'sticky', label: 'Stay at the top when scrolling', type: 'select', options: ['yes', 'no'] }, accent],
  defaults: {
    name: 'Your Business', logo: '',
    links: [{ label: 'Services', url: '#services' }, { label: 'About', url: '#about' }, { label: 'Prices', url: '#prices' }, { label: 'Contact', url: '#contact' }],
    whatsapp: '919800000000', waLabel: 'WhatsApp', sticky: 'yes', accent: '#2f5bea',
  },
  css: `.sfb-nav{background:rgba(255,255,255,.92);backdrop-filter:saturate(1.4) blur(10px);-webkit-backdrop-filter:saturate(1.4) blur(10px);border-bottom:1px solid #eef2f7;z-index:50}
.sfb-nav.is-sticky{position:sticky;top:0}
.sfb-nav .sfb-in{display:flex;align-items:center;gap:24px;height:70px}
.sfb-nav-brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:1.2rem;color:#0f172a;text-decoration:none;margin-right:auto;letter-spacing:-.01em}
.sfb-nav-brand img{height:36px;width:auto;display:block}
.sfb-nav-links{display:flex;gap:26px}
.sfb-nav-links a{color:#334155;text-decoration:none;font-weight:600;font-size:.95rem}
.sfb-nav-links a:hover{color:var(--sfb-a)}
.sfb-nav .sfb-btn{padding:10px 16px;font-size:.9rem}
.sfb-nav-tg{display:none}
.sfb-nav-burger{display:none;width:42px;height:42px;border-radius:10px;border:1px solid #e2e8f0;cursor:pointer;align-items:center;justify-content:center;flex-direction:column;gap:4px}
.sfb-nav-burger i{display:block;width:18px;height:2px;background:#0f172a;border-radius:2px}
@media(max-width:820px){.sfb-nav-burger{display:flex}.sfb-nav .sfb-btn span{display:none}.sfb-nav .sfb-btn{padding:10px}
.sfb-nav-links{display:none;position:absolute;left:0;right:0;top:70px;background:#fff;flex-direction:column;gap:0;border-bottom:1px solid #eef2f7;box-shadow:0 20px 30px -20px rgba(15,23,42,.3)}
.sfb-nav-links a{padding:15px 24px;border-top:1px solid #f1f5f9}
.sfb-nav-tg:checked~.sfb-nav-links{display:flex}.sfb-nav{position:relative}.sfb-nav.is-sticky{position:sticky}}`,
  html: (p) => {
    const id = 'sfn' + Math.abs([...String(p.name || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)).toString(36)
    return `<header class="sfb sfb-nav${p.sticky === 'no' ? '' : ' is-sticky'}" style="${accentVar(p.accent)}"><div class="sfb-in">
  <a class="sfb-nav-brand" href="#">${p.logo ? `<img src="${esc(p.logo)}" alt="${esc(p.name)}" />` : ''}${esc(p.name)}</a>
  <input class="sfb-nav-tg" type="checkbox" id="${id}" aria-label="Open menu" />
  <nav class="sfb-nav-links">${(p.links || []).map((l) => `<a href="${href(l.url)}">${esc(l.label)}</a>`).join('')}</nav>
  ${p.whatsapp ? `<a class="sfb-btn sfb-btn-wa" href="${waLink(p.whatsapp)}" target="_blank" rel="noopener" aria-label="WhatsApp">${ICON.whatsapp}<span>${esc(p.waLabel || 'WhatsApp')}</span></a>` : ''}
  <label class="sfb-nav-burger" for="${id}" aria-label="Menu"><i></i><i></i><i></i></label>
</div></header>`
  },
}

export const BLOCK_LIST = [navbar, hero, services, about, facts, reviews, team, gallery, pricing, faq, cta, contact, footer]
