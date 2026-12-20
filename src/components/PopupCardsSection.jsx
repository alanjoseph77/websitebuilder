import React from 'react'
import { ArrowRight, Camera, EyeOff, Gift, Link2, PenLine, Sparkles } from 'lucide-react'

const DESIGNS = [
  ['christmas', 'A Christmas Spectacular', 'A toy theatre with Santa, a snowman and a glowing tree'],
  ['workshop', 'Santa\u2019s Workshop', 'A cosy fireside, a shelf of toys and Santa waving hello'],
  ['village', 'Silent Night Village', 'Santa\u2019s sleigh flies past the moon over snowy rooftops'],
  ['lantern', 'Star Lantern Street', 'Star lanterns, string lights, plum cake and diyas'],
]
const FEATURES = [
  [Link2, 'One link for everyone', 'Send it on WhatsApp or anywhere. Friends can pass it on, and everyone signs the same card.'],
  [PenLine, 'Draw or type', 'Fourteen handwriting styles, gold and silver ink, and notes you can move, turn and resize.'],
  [Sparkles, 'Live notes', 'New notes appear on everyone\u2019s card as they are added, with a little note saying who signed.'],
  [Camera, 'A picture for Instagram', 'Make a Story or Post picture of the card, with a caption ready to paste.'],
  [Gift, 'Opens on Christmas Day', 'Friends sign now, and the person it\u2019s for gets a link that opens on the 25th.'],
  [EyeOff, 'You stay in charge', 'Whoever makes the card can hide a note. Words are locked and only people with the link can read them.'],
]

const CSS = `
  .pc-section { background: #12060b; color: #f6ead0; border-top: 1px solid rgba(255,255,255,0.06); }
  .pc-inner { max-width: 1240px; margin: 0 auto; }
  .pc-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 56px; align-items: center; }
  .pc-top h2 { font-size: clamp(2.2rem, 4.6vw, 3.6rem); font-weight: 800; line-height: 1.08; letter-spacing: -0.03em; color: #fff; text-wrap: balance; margin: 0 0 20px; }
  .pc-top p { font-size: 1.12rem; line-height: 1.65; color: #d8c9c0; max-width: 46ch; margin: 0 0 32px; }
  .pc-btns { display: flex; gap: 14px; flex-wrap: wrap; }
  .pc-btns a { display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 26px; border-radius: 32px; font-size: 1rem; font-weight: 700; text-decoration: none; transition: background 0.2s, border-color 0.2s; }
  .pc-make { background: #c2283a; color: #fff; border: 1px solid #c2283a; }
  .pc-make:hover { background: #a51c2c; border-color: #a51c2c; }
  .pc-try { background: transparent; color: #f6ead0; border: 1px solid rgba(246,234,208,0.3); }
  .pc-try:hover { border-color: #e9c46a; }
  .pc-btns a:focus-visible { outline: 2px solid #e9c46a; outline-offset: 3px; }
  .pc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .pc-grid a { display: block; color: inherit; text-decoration: none; border-radius: 16px; overflow: hidden; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); transition: transform 0.2s, border-color 0.2s; }
  .pc-grid a:hover { transform: translateY(-3px); border-color: #e9c46a; }
  .pc-grid img { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; }
  .pc-grid div { padding: 12px 14px 14px; }
  .pc-grid strong { display: block; color: #fff; font-size: 1.02rem; }
  .pc-grid span { font-size: 0.9rem; color: #c7b8ae; line-height: 1.45; }
  .pc-steps { list-style: none; margin: 80px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid rgba(246,234,208,0.16); }
  .pc-steps li { padding: 26px 32px 0 0; }
  .pc-steps li + li { padding-left: 32px; border-left: 1px solid rgba(246,234,208,0.16); }
  .pc-steps h3 { font-size: 1.15rem; font-weight: 700; color: #fff; margin: 0 0 8px; }
  .pc-steps p { font-size: 0.98rem; line-height: 1.6; color: #d8c9c0; margin: 0; max-width: 38ch; }
  .pc-features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 36px 32px; margin-top: 72px; }
  .pc-features svg { color: #e9c46a; margin-bottom: 14px; }
  .pc-features h4 { font-size: 1.08rem; font-weight: 700; color: #fff; margin: 0 0 6px; }
  .pc-features p { font-size: 0.95rem; line-height: 1.6; color: #d8c9c0; margin: 0; }
  @media (max-width: 960px) {
    .pc-top { grid-template-columns: minmax(0, 1fr); gap: 40px; }
    .pc-features { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 720px) {
    .pc-btns { flex-direction: column; }
    .pc-steps { grid-template-columns: minmax(0, 1fr); border-top: 0; margin-top: 56px; }
    .pc-steps li, .pc-steps li + li { padding: 20px 0; border-left: 0; border-top: 1px solid rgba(246,234,208,0.16); }
  }
  @media (max-width: 520px) { .pc-grid, .pc-features { grid-template-columns: minmax(0, 1fr); } }
`

/** Landing page section for the pop-up cards that live at /card/ (public/card). */
export default function PopupCardsSection() {
  return (
    <section id="cards" className="lp-padding pc-section" aria-labelledby="pc-title">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="pc-inner">
        <div className="pc-top">
          <div>
            <h2 id="pc-title">A Christmas card the whole group signs</h2>
            <p>
              Pick a 3D pop-up card and share one link. Friends, family or the whole office add their notes, pass it on,
              and watch it fill up. Then share a picture of it on Instagram.
            </p>
            <div className="pc-btns">
              <a className="pc-make" href="/card/?make">Make a card <ArrowRight size={18} /></a>
              <a className="pc-try" href="/card/?design=christmas#demo">Try it first</a>
            </div>
          </div>
          <div className="pc-grid">
            {DESIGNS.map(([id, name, text]) => (
              <a key={id} href={`/card/?d=${id}`}>
                <img src={`/card/img/thumb_${id}.jpg`} width="600" height="400" loading="lazy" alt={`The ${name} pop-up card, closed`} />
                <div><strong>{name}</strong><span>{text}</span></div>
              </a>
            ))}
          </div>
        </div>

        <ol className="pc-steps">
          <li><h3>1. Pick a design</h3><p>Write who it&rsquo;s for and who it&rsquo;s from. There is no account to make.</p></li>
          <li><h3>2. Share the link</h3><p>Everyone who opens it can sign and send it on to more people.</p></li>
          <li><h3>3. Open it together</h3><p>The card pops up with every note inside. Make a picture to post or keep.</p></li>
        </ol>

        <div className="pc-features">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title}><Icon size={26} aria-hidden="true" /><h4>{title}</h4><p>{text}</p></div>
          ))}
        </div>
      </div>
    </section>
  )
}
