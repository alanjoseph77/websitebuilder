import React, { useEffect, useMemo, useRef, useState } from 'react'
import { startGarden } from './startGarden'
import { LIMITS, MAX_NOTES, PRESETS, forWalking, loadDraft, saveDraft, surpriseLink, tidy } from './surprise'
import './garden.css'

const FONTS_HREF = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Serif:ital,wght@0,300;0,400;1,300&family=Figtree:wght@400;500;600&display=swap'
const isTouch = () => window.matchMedia('(pointer:coarse)').matches

// a small tile of film grain laid over the scene
function makeGrain() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const im = g.createImageData(128, 128)
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255
    im.data[i + 3] = 255
  }
  g.putImageData(im, 0, 0)
  return { backgroundImage: `url(${c.toDataURL()})` }
}

/**
 * Night Garden: a lantern-lit 3D walk made for one favourite person.
 * Props:
 *   gift    a surprise opened from a link; leave empty for the person making one
 *   broken  true when the link could not be read (gift is then empty)
 *   edit    open with the writing panel showing
 *   onExit  called by "Back to site"
 *   onMake  called when someone who received a walk wants to make their own
 */
export default function Garden({ gift = null, broken = false, edit = false, onExit, onMake }) {
  const host = useRef(null)
  const stick = useRef(null)
  const knob = useRef(null)
  const garden = useRef(null)

  const [draft, setDraft] = useState(loadDraft)
  const walk = useMemo(() => gift || forWalking(draft), [gift, draft])
  const [preview, setPreview] = useState(false)
  const asGuest = Boolean(gift) || preview

  const [failed, setFailed] = useState(false)
  const [walking, setWalking] = useState(false)
  const [editing, setEditing] = useState(edit && !gift)
  const [note, setNote] = useState(-1)
  const [found, setFound] = useState(0)
  const [letter, setLetter] = useState(false)
  const [finished, setFinished] = useState(false)
  const [stroll, setStroll] = useState(false)
  const [muted, setMuted] = useState(false)
  const [touch, setTouch] = useState(isTouch)
  const [grain] = useState(makeGrain)

  // the 3D scene lives outside React; it is built once and cleaned up on exit
  useEffect(() => {
    if (!document.querySelector('link[data-garden-fonts]')) {
      const l = document.createElement('link')
      l.rel = 'stylesheet'; l.href = FONTS_HREF; l.setAttribute('data-garden-fonts', '')
      document.head.appendChild(l)
    }
    const g = startGarden(host.current, {
      name: walk.to,
      noteCount: walk.notes.length,
      stick: stick.current,
      knob: knob.current,
      on: {
        onNote: (i, n) => { setNote(i); setFound(n) },
        onNoteClose: () => setNote(-1),
        onLetter: () => { garden.current.setPaused(true); setLetter(true) },
        onStroll: setStroll,
        onMuted: setMuted,
        onTouch: () => setTouch(true),
      },
    })
    if (!g) { setFailed(true); return undefined }
    garden.current = g
    return () => { garden.current = null; g.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { if (!gift) saveDraft(draft) }, [draft, gift])

  const begin = (guided) => { setWalking(true); garden.current.start(guided) }

  // back to the first stone with every note sealed again
  const rewind = () => {
    garden.current?.reset({ name: walk.to, noteCount: walk.notes.length })
    setWalking(false); setNote(-1); setFound(0); setLetter(false); setFinished(false)
  }
  const openEditor = () => { rewind(); setPreview(false); setEditing(true) }
  const closeEditor = (asPreview) => { rewind(); setEditing(false); setPreview(asPreview) }

  const closeLetter = () => {
    setLetter(false); setFinished(true)
    garden.current.setPaused(false)
    garden.current.showName()
  }
  const readAgain = () => { garden.current.setPaused(true); setLetter(true) }

  const total = walk.notes.length
  const progress = finished ? (walk.to ? 'Every light is for you' : 'Stay as long as you like')
    : found < total ? `${found} of ${total} ${total === 1 ? 'note' : 'notes'} found`
    : 'Look for the blossom tree, over the bridge'

  return (
    <div className="garden-root">
      <div ref={host} />
      <div className="gd-vignette" aria-hidden="true" />
      <div className="gd-grain" aria-hidden="true" style={grain} />

      {walking && (
        <>
          <header className="gd-top">
            <div className="gd-chip" aria-live="polite">
              <strong>{walk.to ? `For ${walk.to}` : 'Night Garden Path'}</strong>
              <span>{progress}</span>
            </div>
            <div className="gd-row">
              {finished && walk.letter && <button type="button" className="gd-pill" onClick={readAgain}>Read the letter</button>}
              {preview && <button type="button" className="gd-pill" onClick={openEditor}>Back to editing</button>}
              {!asGuest && <button type="button" className="gd-pill" onClick={openEditor}>Make it for someone</button>}
              {gift && finished && <button type="button" className="gd-pill" onClick={onMake}>Make one yourself</button>}
              {!preview && <button type="button" className="gd-pill" onClick={onExit}>Back to site</button>}
            </div>
          </header>

          <footer className="gd-low">
            {note >= 0 && walk.notes[note] && (
              <NoteCard key={note} text={walk.notes[note]} touch={touch} onClose={() => garden.current.closeNote()} />
            )}
            <div className="gd-row">
              <button type="button" className="gd-pill" aria-pressed={stroll} onClick={(e) => { garden.current.setStroll(!stroll); e.currentTarget.blur() }}>
                {stroll ? 'Stop guiding' : 'Guide me'}
              </button>
              {touch && <button type="button" className="gd-pill" onClick={(e) => { garden.current.jump(); e.currentTarget.blur() }}>Jump</button>}
              <button type="button" className="gd-pill" onClick={(e) => { garden.current.setMuted(!muted); e.currentTarget.blur() }}>
                {muted ? 'Sound off' : 'Sound on'}
              </button>
            </div>
            <p className="gd-hint">
              {touch ? 'Left thumb walks. Right thumb looks.' : 'WASD walks, drag or click to look, Space jumps. Esc frees the cursor.'}
            </p>
          </footer>
        </>
      )}

      {!walking && !editing && (
        <StartCard
          walk={walk} gift={asGuest} broken={broken} failed={failed} touch={touch}
          onBegin={begin} onEdit={openEditor} onExit={preview ? openEditor : onExit}
          exitLabel={preview ? 'Back to editing' : 'Back to site'}
        />
      )}

      {editing && (
        <Editor draft={draft} setDraft={setDraft} canWalk={!failed} onPreview={() => closeEditor(true)} onClose={() => closeEditor(false)} />
      )}

      {letter && <Letter walk={walk} onClose={closeLetter} />}

      <div ref={stick} className="gd-stick"><div ref={knob} className="gd-knob" /></div>
    </div>
  )
}

function StartCard({ walk, gift, broken, failed, touch, onBegin, onEdit, onExit, exitLabel }) {
  const title = gift && walk.to ? `${walk.to}, this is for you` : 'Night Garden Path'
  let line = 'Hide notes along a lantern-lit path and send it to your favourite person.'
  if (broken) line = 'This surprise link looks incomplete, so its notes could not be opened. Ask for the link again, or look around the garden.'
  else if (gift) line = `${walk.from || 'Someone'} left notes for you in this garden. Follow the pink lights, then cross the bridge to the blossom tree.`

  return (
    <section className="gd-start" aria-labelledby="gd-title">
      <span className="gd-moon" aria-hidden="true" />
      <h1 id="gd-title">{title}</h1>
      <p>{line}</p>
      {!touch && !failed && (
        <ul className="gd-keys" aria-label="Controls">
          <li><kbd>WASD</kbd> walk</li><li><kbd>Mouse</kbd> look</li><li><kbd>F</kbd> guide me</li><li><kbd>M</kbd> mute</li>
        </ul>
      )}
      {failed && <p className="gd-err">This browser could not start 3D graphics, so the garden cannot be drawn here. Try a recent version of Chrome, Safari or Edge.</p>}
      {gift ? (
        !failed && (
          <>
            <button type="button" className="gd-main" onClick={() => onBegin(true)}>Guide me through <span aria-hidden="true">→</span></button>
            <button type="button" className="gd-second" onClick={() => onBegin(false)}>Walk by myself</button>
          </>
        )
      ) : (
        <>
          <button type="button" className="gd-main" onClick={onEdit}>Make it for someone <span aria-hidden="true">→</span></button>
          {!failed && <button type="button" className="gd-second" onClick={() => onBegin(false)}>Just walk</button>}
        </>
      )}
      <button type="button" className="gd-link" onClick={onExit}>{exitLabel}</button>
    </section>
  )
}

function NoteCard({ text, touch, onClose }) {
  return (
    <div className="gd-note" role="status">
      <p>{text}</p>
      <button type="button" onClick={onClose}>Keep walking {!touch && <kbd>E</kbd>}</button>
    </div>
  )
}

function Letter({ walk, onClose }) {
  const btn = useRef(null)
  useEffect(() => {
    btn.current.focus({ preventScroll: true })
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return (
    <div className="gd-shade">
      <article className="gd-letter" role="dialog" aria-modal="true" aria-label={walk.to ? `A letter for ${walk.to}` : 'The letter'}>
        {walk.to && <h2>Dear {walk.to},</h2>}
        <p>{walk.letter || 'You found the blossom tree. Stay as long as you like.'}</p>
        {walk.from && <p className="gd-sign">{walk.from}</p>}
        <button ref={btn} type="button" onClick={onClose}>Look up</button>
      </article>
    </div>
  )
}

function Editor({ draft, setDraft, canWalk, onPreview, onClose }) {
  const [status, setStatus] = useState('')
  const [link, setLink] = useState('')
  const nameField = useRef(null)
  const set = (patch) => { setDraft((d) => tidy({ ...d, ...patch })); setStatus(''); setLink('') }
  const setNote = (i, v) => set({ notes: draft.notes.map((n, k) => (k === i ? v : n)) })

  useEffect(() => { if (!isTouch()) nameField.current.focus({ preventScroll: true }) }, [])

  // switching who it is for swaps the starter words, but never overwrites words someone has written
  const setKind = (kind) => {
    const old = PRESETS[draft.kind]
    const patch = { kind }
    if (JSON.stringify(draft.notes) === JSON.stringify(old.notes)) patch.notes = PRESETS[kind].notes
    if (draft.letter === old.letter) patch.letter = PRESETS[kind].letter
    set(patch)
  }

  const ready = () => {
    if (draft.to.trim()) return surpriseLink(draft)
    setStatus('Add their name first.'); nameField.current.focus()
    return ''
  }
  const copy = async () => {
    const url = ready()
    if (!url) return
    setLink(url)
    try { await navigator.clipboard.writeText(url); setStatus('Link copied. Send it to them when the moment is right.') }
    catch { setStatus('Copy this link and send it to them:') }
  }
  const share = async () => {
    const url = ready()
    if (!url) return
    try { await navigator.share({ title: `A walk for ${draft.to.trim()}`, text: 'I made something for you. Open it with the sound on.', url }) }
    catch { /* closed the share menu */ }
  }

  return (
    <aside className="gd-sheet" aria-label="Make a surprise walk">
      <div className="gd-sheet-head">
        <h2>Make a surprise walk</h2>
        <button type="button" className="gd-link" onClick={onClose}>Close</button>
      </div>

      <div className="gd-two">
        <label>Their name
          <input ref={nameField} value={draft.to} maxLength={LIMITS.to} autoComplete="off" onChange={(e) => set({ to: e.target.value })} />
        </label>
        <label>From
          <input value={draft.from} maxLength={LIMITS.from} autoComplete="off" onChange={(e) => set({ from: e.target.value })} />
        </label>
      </div>

      <label>Who is it for?
        <select value={draft.kind} onChange={(e) => setKind(e.target.value)}>
          {Object.entries(PRESETS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
        </select>
      </label>

      <fieldset>
        <legend>Notes along the path</legend>
        {draft.notes.map((n, i) => (
          <div className="gd-noterow" key={i}>
            <textarea aria-label={`Note ${i + 1}`} rows={2} value={n} maxLength={LIMITS.note} onChange={(e) => setNote(i, e.target.value)} />
            {draft.notes.length > 1 && (
              <button type="button" className="gd-link" aria-label={`Remove note ${i + 1}`} onClick={() => set({ notes: draft.notes.filter((_, k) => k !== i) })}>Remove</button>
            )}
          </div>
        ))}
        {draft.notes.length < MAX_NOTES && (
          <button type="button" className="gd-pill" onClick={() => set({ notes: [...draft.notes, ''] })}>Add a note</button>
        )}
      </fieldset>

      <label>The letter under the blossom tree
        <textarea rows={7} value={draft.letter} maxLength={LIMITS.letter} onChange={(e) => set({ letter: e.target.value })} />
      </label>

      <div className="gd-actions">
        <button type="button" className="gd-main" onClick={copy}>Copy surprise link</button>
        {canWalk && <button type="button" className="gd-second" onClick={onPreview}>Preview the walk</button>}
        {typeof navigator.share === 'function' && <button type="button" className="gd-second" onClick={share}>Share</button>}
        <p className="gd-status" role="status">{status}</p>
        {link && <input className="gd-url" readOnly value={link} aria-label="Surprise link" onFocus={(e) => e.target.select()} />}
        <p className="gd-fine">Your words travel inside the link, so anyone who has it can read them. To change something later, send a new link.</p>
      </div>
    </aside>
  )
}
