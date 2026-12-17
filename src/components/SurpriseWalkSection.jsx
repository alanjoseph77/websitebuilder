import React from 'react'
import { ArrowRight } from 'lucide-react'

const CSS = `
  .sw-section { background: #070b1f; color: #f1ecf7; border-top: 1px solid rgba(255,255,255,0.06); }
  .sw-inner { max-width: 1240px; margin: 0 auto; }
  .sw-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); gap: 64px; align-items: center; }
  .sw-top h2 { font-size: clamp(2.2rem, 4.6vw, 3.6rem); font-weight: 800; line-height: 1.08; letter-spacing: -0.03em; color: #fff; text-wrap: balance; margin: 0 0 20px; }
  .sw-top p { font-size: 1.12rem; line-height: 1.65; color: #b4b7cf; max-width: 46ch; margin: 0 0 32px; }
  .sw-btns { display: flex; gap: 14px; flex-wrap: wrap; }
  .sw-btns button { display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 26px; border-radius: 32px; font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer; transition: background 0.2s, border-color 0.2s; }
  .sw-make { background: #ea580c; color: #fff; border: 1px solid #ea580c; }
  .sw-make:hover { background: #c2410c; border-color: #c2410c; }
  .sw-walk { background: transparent; color: #f1ecf7; border: 1px solid rgba(241,236,247,0.3); }
  .sw-walk:hover { border-color: #ffc97a; }
  .sw-btns button:focus-visible { outline: 2px solid #ffc97a; outline-offset: 3px; }
  .sw-art { position: relative; margin: 0 0 44px 28px; }
  .sw-art img { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; object-fit: cover; border-radius: 20px; box-shadow: 0 30px 70px rgba(0,0,0,0.5); }
  .sw-paper { position: absolute; left: -28px; bottom: -44px; width: min(300px, 72%); background: #fff3e0; color: #3b2430; border-radius: 6px; padding: 20px 22px; transform: rotate(-2deg); box-shadow: 0 18px 44px rgba(0,0,0,0.45); font-family: "IBM Plex Serif", Georgia, serif; font-size: 1.05rem; line-height: 1.45; }
  .sw-steps { list-style: none; margin: 88px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid rgba(241,236,247,0.16); }
  .sw-steps li { padding: 26px 32px 0 0; }
  .sw-steps li + li { padding-left: 32px; border-left: 1px solid rgba(241,236,247,0.16); }
  .sw-steps h3 { font-size: 1.15rem; font-weight: 700; color: #fff; margin: 0 0 8px; }
  .sw-steps p { font-size: 0.98rem; line-height: 1.6; color: #b4b7cf; margin: 0; max-width: 38ch; }
  @media (max-width: 960px) {
    .sw-top { grid-template-columns: minmax(0, 1fr); gap: 40px; }
    .sw-art { margin-left: 0; }
    .sw-paper { left: 16px; }
    .sw-steps { margin-top: 64px; }
  }
  @media (max-width: 720px) {
    .sw-btns { flex-direction: column; }
    .sw-steps { grid-template-columns: minmax(0, 1fr); border-top: 0; }
    .sw-steps li, .sw-steps li + li { padding: 20px 0; border-left: 0; border-top: 1px solid rgba(241,236,247,0.16); }
    .sw-paper { font-size: 0.95rem; padding: 16px 18px; }
  }
`

/** Landing page section for the night garden. onOpen(true) opens it ready to write, onOpen(false) just opens the garden. */
export default function SurpriseWalkSection({ onOpen }) {
  return (
    <section id="surprise-walk" className="lp-padding sw-section" aria-labelledby="sw-title">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="sw-inner">
        <div className="sw-top">
          <div>
            <h2 id="sw-title">A surprise walk for your favourite person</h2>
            <p>
              Hide your words along a lantern-lit garden path. They follow the lights, open each note,
              and cross the bridge to find your letter and their name glowing in the night sky.
            </p>
            <div className="sw-btns">
              <button type="button" className="sw-make" onClick={() => onOpen(true)}>Make a surprise walk <ArrowRight size={18} /></button>
              <button type="button" className="sw-walk" onClick={() => onOpen(false)}>Walk the garden</button>
            </div>
          </div>
          <div className="sw-art">
            <img src="/assets/img/garden_name.jpg" width="1600" height="1000" loading="lazy" alt="A red wooden bridge at night under the northern lights, with the name Meera written in points of light above it" />
            <div className="sw-paper">You make ordinary days worth keeping.</div>
          </div>
        </div>

        <ol className="sw-steps">
          <li><h3>1. Write it</h3><p>Add their name, up to six notes and a final letter. Starter words are there if you get stuck.</p></li>
          <li><h3>2. Send the link</h3><p>Copy it into WhatsApp, a message or an email. There is nothing to install and no account to make.</p></li>
          <li><h3>3. They walk</h3><p>It opens on a phone or a computer. They can explore freely, or let the garden guide them.</p></li>
        </ol>
      </div>
    </section>
  )
}
