import React from 'react'
import { ArrowRight, Disc3, Gift, Heart, Image as ImageIcon, Mail, PartyPopper, Share2, Sparkles } from 'lucide-react'

const FEATURES = [
  [Mail, 'Letter boxes on the path', 'Up to six red letter boxes. The door swings open and your note slides out.'],
  [Sparkles, 'The surprise', 'The house waits in the dark. They step in, the lights come on and confetti falls.'],
  [Gift, 'Gifts and cake', 'Up to three boxes with your message inside, and candles to blow out.'],
  [ImageIcon, 'Pictures on the walls', 'Hang up to eight pictures with captions. A photo walk takes them past every one.'],
  [Disc3, 'Music and wishes', 'A record player with three soft tunes, and a jar of wishes to pick from.'],
  [Heart, 'Your letter', 'The last one opens under the blossom tree, across the red bridge.'],
  [PartyPopper, 'Japanese fireworks', 'They light the firecrackers, look up, and their name bursts open in the sky.'],
  [Share2, 'One link to send', 'Share it on WhatsApp or anywhere else. Malayalam, Hindi and emoji all work.'],
]
const KEYS = [['W A S D', 'Walk'], ['Drag', 'Look around'], ['F', 'Guide me'], ['E', 'Open'], ['Space', 'Jump'], ['M', 'Mute'], ['Phone', 'Joystick walks, drag to look']]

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
  .sw-art { position: relative; margin: 0 0 64px 28px; }
  .sw-art img { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; object-fit: cover; border-radius: 20px; box-shadow: 0 30px 70px rgba(0,0,0,0.5); }
  .sw-art .sw-room { position: absolute; left: -28px; bottom: -64px; width: 46%; height: auto; aspect-ratio: 1000 / 660; border: 7px solid #fff3e0; border-radius: 6px; transform: rotate(-2.5deg); box-shadow: 0 18px 44px rgba(0,0,0,0.5); }
  .sw-steps { list-style: none; margin: 88px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid rgba(241,236,247,0.16); }
  .sw-steps li { padding: 26px 32px 0 0; }
  .sw-steps li + li { padding-left: 32px; border-left: 1px solid rgba(241,236,247,0.16); }
  .sw-steps h3 { font-size: 1.15rem; font-weight: 700; color: #fff; margin: 0 0 8px; }
  .sw-steps p { font-size: 0.98rem; line-height: 1.6; color: #b4b7cf; margin: 0; max-width: 38ch; }
  .sw-scenes { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; margin-top: 88px; }
  .sw-scenes figure { margin: 0; }
  .sw-scenes img { display: block; width: 100%; height: auto; aspect-ratio: 8 / 5; object-fit: cover; border-radius: 16px; }
  .sw-scenes figcaption { margin-top: 14px; font-size: 0.98rem; line-height: 1.6; color: #b4b7cf; }
  .sw-scenes strong { display: block; font-size: 1.15rem; color: #fff; }
  .sw-section .sw-h { font-size: clamp(1.7rem, 3.2vw, 2.4rem); font-weight: 800; letter-spacing: -0.02em; line-height: 1.15; color: #fff; text-wrap: balance; margin: 88px 0 32px; }
  .sw-features { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 36px 32px; }
  .sw-features svg { color: #ffa9d2; margin-bottom: 14px; }
  .sw-features h4 { font-size: 1.08rem; font-weight: 700; color: #fff; margin: 0 0 6px; }
  .sw-features p { font-size: 0.95rem; line-height: 1.6; color: #b4b7cf; margin: 0; }
  .sw-keys { list-style: none; padding: 22px 0 0; margin: 56px 0 0; border-top: 1px solid rgba(241,236,247,0.16); display: flex; flex-wrap: wrap; gap: 12px 26px; font-size: 0.92rem; color: #d7d9ea; }
  .sw-keys li { display: flex; align-items: center; gap: 9px; }
  .sw-keys kbd { font: 700 0.76rem/1 ui-monospace, monospace; color: #ffc97a; background: rgba(255,201,122,0.1); border: 1px solid rgba(255,201,122,0.34); border-radius: 6px; padding: 6px 8px; }
  .sw-end { margin-top: 88px; padding: 56px 32px; border-radius: 24px; text-align: center; background: radial-gradient(90% 130% at 15% 0%, rgba(255,140,190,0.2), transparent 60%), radial-gradient(90% 130% at 90% 100%, rgba(255,196,120,0.16), transparent 60%), #10163a; }
  .sw-section .sw-end .sw-h { margin: 0 0 12px; }
  .sw-end p { color: #c5c8de; font-size: 1.05rem; line-height: 1.6; margin: 0 auto 28px; max-width: 46ch; }
  .sw-end .sw-btns { justify-content: center; }
  @media (max-width: 1000px) { .sw-features { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 960px) {
    .sw-top { grid-template-columns: minmax(0, 1fr); gap: 40px; }
    .sw-art { margin-left: 0; }
    .sw-art .sw-room { left: 12px; bottom: -48px; }
    .sw-steps { margin-top: 64px; }
  }
  @media (max-width: 520px) { .sw-features { grid-template-columns: minmax(0, 1fr); gap: 28px; } }
  @media (max-width: 720px) {
    .sw-scenes { grid-template-columns: minmax(0, 1fr); margin-top: 48px; }
    .sw-section .sw-h { margin: 64px 0 28px; }
    .sw-end { margin-top: 64px; padding: 40px 20px; }
    .sw-btns { flex-direction: column; }
    .sw-steps { grid-template-columns: minmax(0, 1fr); border-top: 0; }
    .sw-steps li, .sw-steps li + li { padding: 20px 0; border-left: 0; border-top: 1px solid rgba(241,236,247,0.16); }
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
              Hide notes along a lantern-lit garden path. They follow the lights to a little house, where the doors
              slide open on a room full of surprises. Then your letter, and fireworks that spell their name.
            </p>
            <div className="sw-btns">
              <button type="button" className="sw-make" onClick={() => onOpen(true)}>Make a surprise walk <ArrowRight size={18} /></button>
              <button type="button" className="sw-walk" onClick={() => onOpen(false)}>Walk the garden</button>
            </div>
          </div>
          <div className="sw-art">
            <img src="/assets/img/garden_name.jpg" width="1600" height="1000" loading="lazy" alt="The view from the cherry tree over the red bridge, with the name Meera written in points of light in the night sky" />
            <img className="sw-room" src="/assets/img/garden_house.jpg" width="1000" height="660" loading="lazy" alt="Inside the surprise house: a birthday cake, wrapped gifts, balloons, pictures on the walls and a banner that reads For Meera" />
          </div>
        </div>

        <ol className="sw-steps">
          <li><h3>1. Write it</h3><p>Add your notes, then fill the house with gifts, pictures, wishes and music. Starter words are there if you get stuck.</p></li>
          <li><h3>2. Send the link</h3><p>Copy it into WhatsApp, a message or an email. There is nothing to install and no account to make.</p></li>
          <li><h3>3. They walk</h3><p>It opens on a phone or a computer. They can explore freely, or let the garden guide them.</p></li>
        </ol>

        <div className="sw-scenes">
          <figure>
            <img src="/assets/img/garden_outside.jpg" width="1200" height="750" loading="lazy" alt="The surprise house at night, with a curved blue roof, red posts, glowing paper screens and lanterns" />
            <figcaption><strong>The little house</strong>Pick a birthday, love, friends or family room and make it theirs.</figcaption>
          </figure>
          <figure>
            <img src="/assets/img/garden_fireworks.jpg" width="1200" height="750" loading="lazy" alt="A lantern-lit fireworks deck by the pond, with the name Meera spelled out in sparks above it" />
            <figcaption><strong>The fireworks</strong>A hanabi show from the deck by the pond, ending with their name.</figcaption>
          </figure>
          <figure>
            <img src="/assets/img/garden_tree.jpg" width="1200" height="750" loading="lazy" alt="A red arched bridge between stone lanterns, leading over a lotus pond to a glowing cherry tree under the stars" />
            <figcaption><strong>The blossom tree</strong>Across the bridge, where your letter is waiting.</figcaption>
          </figure>
        </div>

        <h3 className="sw-h">Everything they can find</h3>
        <div className="sw-features">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title}><Icon size={26} aria-hidden="true" /><h4>{title}</h4><p>{text}</p></div>
          ))}
        </div>

        <ul className="sw-keys" aria-label="Controls">
          {KEYS.map(([key, what]) => <li key={key}><kbd>{key}</kbd> {what}</li>)}
        </ul>

        <div className="sw-end">
          <h3 className="sw-h">Who comes to mind first?</h3>
          <p>Write their name, change a few words, and the garden is ready to send.</p>
          <div className="sw-btns">
            <button type="button" className="sw-make" onClick={() => onOpen(true)}>Make a surprise walk <ArrowRight size={18} /></button>
            <button type="button" className="sw-walk" onClick={() => onOpen(false)}>Walk the garden</button>
          </div>
        </div>
      </div>
    </section>
  )
}
