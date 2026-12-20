import React, { useEffect, useRef, useState } from 'react'
import { ARTS, artImage } from './art'
import { CENTRES, LIMITS, MAX, MAX_NOTES, PRESETS, ROOM_STYLES, SEASONS, SCREEN_AT, SCREEN_WORDS, TUNES, forWalking, surpriseLink, tidy } from './surprise'
import { eraseShared, explain, linkFor, madeLinks, shrinkPhoto } from '../cloud/share'
import { eraseGift, giftReady, shareGift } from '../cloud/gift'

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

/** The writing panel. Photos are kept beside the draft: photos[i] belongs to draft.house.frames[i]. */
export default function Editor({ draft, setDraft, photos, setPhotos, remembered, canWalk, onPreview, onClose }) {
  const [status, setStatus] = useState('')
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [links, setLinks] = useState(() => madeLinks('walk'))
  const nameField = useRef(null)
  const { house, show } = draft

  const set = (patch) => { setDraft((d) => tidy({ ...d, ...patch })); setStatus(''); setLink('') }
  const setHouse = (patch) => setDraft((d) => { setStatus(''); setLink(''); return tidy({ ...d, house: { ...d.house, ...patch } }) })

  useEffect(() => { if (!window.matchMedia('(pointer:coarse)').matches) nameField.current.focus({ preventScroll: true }) }, [])

  // switching who it is for swaps the starter words, but never overwrites anything someone has changed
  const setKind = (kind) => {
    const old = PRESETS[draft.kind], next = PRESETS[kind]
    const h = { ...house }
    Object.keys(old.house).forEach((k) => {
      if (k === 'frames' && photos.some(Boolean)) return
      if (same(house[k], old.house[k])) h[k] = next.house[k]
    })
    set({ kind, notes: same(draft.notes, old.notes) ? next.notes : draft.notes, letter: draft.letter === old.letter ? next.letter : draft.letter, house: h, show: same(show, old.show) ? next.show : show, ...(next.season ? { season: next.season } : {}) })
  }

  const screen = draft.screen
  const setScreen = (patch) => setDraft((d) => { setStatus(''); setLink(''); return tidy({ ...d, screen: { ...d.screen, ...patch } }) })
  // the house's photos sit at 0..9 and the screen's at SCREEN_AT..; both keep their places
  const setPhoto = (i, value) => setPhotos((p) => { const n = Array.from({ length: SCREEN_AT + MAX.screen }, (_, k) => p[k] || null); n[i] = value; return n })
  const choosePhoto = async (i, file) => {
    if (!file) return
    setStatus(''); setLink('')
    try { setPhoto(i, await shrinkPhoto(file)) } catch (e) { setStatus(explain(e.kind ? e : { kind: 'picture' })) }
  }
  const dropPhoto = (from, i, count) => setPhotos((p) => { const n = Array.from({ length: SCREEN_AT + MAX.screen }, (_, k) => p[k] || null); n.splice(from + i, 1); n.splice(from + count - 1, 0, null); return n })
  const removeFrame = (i) => { dropPhoto(0, i, SCREEN_AT); setHouse({ frames: house.frames.filter((_, k) => k !== i) }) }
  const removePic = (i) => { dropPhoto(SCREEN_AT, i, MAX.screen); setScreen({ pics: screen.pics.filter((_, k) => k !== i) }) }

  const usedPhotos = Array.from({ length: SCREEN_AT + MAX.screen }, (_, k) => (k < SCREEN_AT ? (house.on && k < house.frames.length ? photos[k] || null : null) : (screen.on && k - SCREEN_AT < screen.pics.length ? photos[k] || null : null)))
  const hasPhotos = usedPhotos.some(Boolean)

  // the last link is reused until something changes
  const makeLink = async () => {
    if (!draft.to.trim()) { setStatus('Add their name first.'); nameField.current.focus(); return '' }
    if (link) return link
    // words alone fit in a short link; only photos need online storage
    if (!hasPhotos || !giftReady()) { const url = surpriseLink(draft); setLink(url); return url }
    setBusy(true)
    try {
      setStatus('Wrapping it up…')
      const entry = await shareGift({
        title: draft.to.trim(), data: forWalking(draft), photos: usedPhotos,
        onProgress: (a, b) => setStatus(`Uploading your photos… ${Math.round((a / b) * 100)}%`),
      })
      const url = linkFor(entry)
      setLink(url); setLinks(madeLinks('walk')); setStatus('')
      return url
    } catch (e) { setStatus(explain(e)); return '' } finally { setBusy(false) }
  }
  const left = hasPhotos && !giftReady() ? ' This browser cannot lock photos for sending, so they are not in the link.' : ''
  const copy = async () => {
    const url = await makeLink()
    if (!url) return
    try { await navigator.clipboard.writeText(url); setStatus(`Link copied. Send it when the moment is right.${left}`) } catch { setStatus(`Copy this link and send it to them.${left}`) }
  }
  const share = async () => {
    const url = await makeLink()
    if (!url) return
    try { await navigator.share({ title: `A walk for ${draft.to.trim()}`, text: 'I made something for you. Open it with the sound on.', url }) } catch (e) {
      // some phones only allow the share menu straight after a tap, so offer the link instead
      if (e.name !== 'AbortError') setStatus('The link is ready. Tap Share again, or copy it.')
    }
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
      <Choice label="Who is it for?" value={draft.kind} options={Object.entries(PRESETS).map(([k, p]) => [k, p.label])} onChange={setKind} />
      <Choice label="Season" value={draft.season} options={Object.entries(SEASONS)} onChange={(season) => set({ season })} />

      <Part title="Notes along the path" detail={count(draft.notes.length, 'note', 'notes')} open>
        <Lines name="note" items={draft.notes} max={MAX_NOTES} limit={LIMITS.note} least={1} onChange={(notes) => set({ notes })} />
      </Part>

      <Part title="The surprise house" detail={house.on ? `${count(house.gifts.length, 'gift', 'gifts')}, ${count(house.frames.length, 'picture', 'pictures')}` : 'Off'} open>
        <label className="gd-check"><input type="checkbox" checked={house.on} onChange={(e) => setHouse({ on: e.target.checked })} /> Put a house beside the path</label>
        {house.on && (
          <>
            <div className="gd-two">
              <Choice label="Room style" value={house.style} options={Object.entries(ROOM_STYLES)} onChange={(style) => setHouse({ style })} />
              <Choice label="On the table" value={house.centre} options={Object.entries(CENTRES)} onChange={(centre) => setHouse({ centre })} />
            </div>
            <div className="gd-two">
              <label>Banner
                <input value={house.banner} placeholder={`For ${draft.to.trim() || 'them'}`} maxLength={LIMITS.banner} autoComplete="off" onChange={(e) => setHouse({ banner: e.target.value })} />
              </label>
              <Choice label="Music" value={String(house.tune)} options={TUNES.map((t, i) => [String(i), t])} onChange={(tune) => setHouse({ tune: Number(tune) })} />
            </div>

            <h3>Pictures on the walls</h3>
            {house.frames.map((f, i) => (
              <div className="gd-pic" key={i}>
                <img src={photos[i] || artImage(f.art)} alt="" />
                <div>
                  <input aria-label={`Picture ${i + 1} caption`} placeholder="Caption" value={f.caption} maxLength={LIMITS.caption} onChange={(e) => setHouse({ frames: house.frames.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)) })} />
                  <div className="gd-picrow">
                    <label className="gd-file">{photos[i] ? 'Change photo' : 'Add photo'}
                      <input type="file" accept="image/*" aria-label={`Photo for picture ${i + 1}`} onChange={(e) => { choosePhoto(i, e.target.files[0]); e.target.value = '' }} />
                    </label>
                    {photos[i]
                      ? <button type="button" className="gd-link" onClick={() => setPhoto(i, null)}>Take photo off</button>
                      : <button type="button" className="gd-link" onClick={() => setHouse({ frames: house.frames.map((x, k) => (k === i ? { ...x, art: (x.art + 1) % ARTS.length } : x)) })}>Next drawing</button>}
                    <button type="button" className="gd-link" aria-label={`Remove picture ${i + 1}`} onClick={() => removeFrame(i)}>Remove</button>
                  </div>
                </div>
              </div>
            ))}
            {house.frames.length < MAX.frames && <button type="button" className="gd-pill gd-add" onClick={() => setHouse({ frames: [...house.frames, { art: house.frames.length % ARTS.length, caption: '' }] })}>Add a picture</button>}
            {!remembered && <p className="gd-fine">These photos are too large to remember on this device, so share the walk before you close the page.</p>}

            <h3>Inside the gift boxes</h3>
            <Lines name="gift" items={house.gifts} max={MAX.gifts} limit={LIMITS.gift} least={0} onChange={(gifts) => setHouse({ gifts })} />
            <h3>In the jar of wishes</h3>
            <Lines name="wish" items={house.wishes} max={MAX.wishes} limit={LIMITS.wish} least={0} rows={1} onChange={(wishes) => setHouse({ wishes })} />
          </>
        )}
      </Part>

      <Part title="The photo screen" detail={screen.on ? `${screen.pics.length} of ${MAX.screen} pictures` : 'Off'} open>
        <label className="gd-check"><input type="checkbox" checked={screen.on} onChange={(e) => setScreen({ on: e.target.checked })} /> A screen in the garden that plays your photos, then a celebration</label>
        {screen.on && (
          <>
            <label>Words at the end
              <input value={screen.title} maxLength={LIMITS.words} placeholder={SCREEN_WORDS[draft.kind][0]} onChange={(e) => setScreen({ title: e.target.value })} />
            </label>
            {screen.pics.map((f, i) => (
              <div className="gd-pic" key={i}>
                <img src={photos[SCREEN_AT + i] || artImage(f.art)} alt="" />
                <div>
                  <input aria-label={`Screen picture ${i + 1} caption`} placeholder="Caption" value={f.caption} maxLength={LIMITS.caption} onChange={(e) => setScreen({ pics: screen.pics.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)) })} />
                  <div className="gd-picrow">
                    <label className="gd-file">{photos[SCREEN_AT + i] ? 'Change photo' : 'Add photo'}
                      <input type="file" accept="image/*" aria-label={`Photo for screen picture ${i + 1}`} onChange={(e) => { choosePhoto(SCREEN_AT + i, e.target.files[0]); e.target.value = '' }} />
                    </label>
                    {photos[SCREEN_AT + i]
                      ? <button type="button" className="gd-link" onClick={() => setPhoto(SCREEN_AT + i, null)}>Take photo off</button>
                      : <button type="button" className="gd-link" onClick={() => setScreen({ pics: screen.pics.map((x, k) => (k === i ? { ...x, art: (x.art + 1) % ARTS.length } : x)) })}>Next drawing</button>}
                    <button type="button" className="gd-link" aria-label={`Remove screen picture ${i + 1}`} onClick={() => removePic(i)}>Remove</button>
                  </div>
                </div>
              </div>
            ))}
            {screen.pics.length < MAX.screen && <button type="button" className="gd-pill gd-add" onClick={() => setScreen({ pics: [...screen.pics, { art: screen.pics.length % ARTS.length, caption: '' }] })}>Add a picture</button>}
          </>
        )}
      </Part>

      <Part title="The letter under the blossom tree" detail={draft.letter.trim() ? 'Written' : 'Empty'}>
        <textarea aria-label="Letter" rows={8} value={draft.letter} maxLength={LIMITS.letter} onChange={(e) => set({ letter: e.target.value })} />
      </Part>

      <Part title="Fireworks" detail={show.on ? 'On' : 'Off'} open>
        <label className="gd-check"><input type="checkbox" checked={show.on} onChange={(e) => set({ show: { ...show, on: e.target.checked } })} /> End with Japanese fireworks over the pond</label>
        {show.on && (
          <label>Words in the sky, before their name
            <input value={show.words} maxLength={LIMITS.words} autoComplete="off" onChange={(e) => set({ show: { ...show, words: e.target.value } })} />
          </label>
        )}
      </Part>

      <div className="gd-actions">
        <button type="button" className="gd-main" disabled={busy} onClick={copy}>{busy ? 'Making your link…' : 'Copy surprise link'}</button>
        {typeof navigator.share === 'function' && <button type="button" className="gd-second" disabled={busy} onClick={share}>Share</button>}
        {canWalk && <button type="button" className="gd-second" disabled={busy} onClick={onPreview}>Preview the walk</button>}
        <p className="gd-status" role="status">{status}</p>
        {link && <input className="gd-url" readOnly value={link} aria-label="Surprise link" onFocus={(e) => e.target.select()} />}
        <p className="gd-fine">Anyone who has the link can open it. To change something later, send a new link.</p>
      </div>

      {links.length > 0 && <Sent links={links} onChange={() => { setLinks(madeLinks('walk')); setLink('') }} />}
    </aside>
  )
}

function Part({ title, detail, open = false, children }) {
  return (
    <details className="gd-part" open={open}>
      <summary><span>{title}</span><small>{detail}</small></summary>
      <div>{children}</div>
    </details>
  )
}

function Choice({ label, value, options, onChange }) {
  return (
    <label>{label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  )
}

function Lines({ name, items, max, limit, least, rows = 2, onChange }) {
  return (
    <>
      {items.map((t, i) => (
        <div className="gd-noterow" key={i}>
          <textarea aria-label={`${name[0].toUpperCase()}${name.slice(1)} ${i + 1}`} rows={rows} value={t} maxLength={limit} onChange={(e) => onChange(items.map((x, k) => (k === i ? e.target.value : x)))} />
          {items.length > least && <button type="button" className="gd-link" aria-label={`Remove ${name} ${i + 1}`} onClick={() => onChange(items.filter((_, k) => k !== i))}>Remove</button>}
        </div>
      ))}
      {items.length < max && <button type="button" className="gd-pill gd-add" onClick={() => onChange([...items, ''])}>Add a {name}</button>}
    </>
  )
}

/** Links made on this device, each of which can be erased. */
function Sent({ links, onChange }) {
  const [asking, setAsking] = useState('')
  const [note, setNote] = useState('')
  const erase = async (l) => {
    if (asking !== l.id) { setAsking(l.id); return }
    setNote('Deleting…')
    try { await (l.store === 'rtdb' ? eraseGift(l) : eraseShared(l)); setNote('Deleted. That link no longer opens.') } catch (e) { setNote(e.kind === 'offline' ? explain(e) : 'It could not be deleted. Please try again.') }
    setAsking(''); onChange()
  }
  return (
    <Part title="Links you have made" detail={String(links.length)}>
      {links.map((l) => (
        <div className="gd-sent" key={l.id}>
          <span>{l.title}<small>{new Date(l.at).toLocaleDateString()}</small></span>
          <button type="button" className="gd-link" onClick={() => navigator.clipboard.writeText(linkFor(l)).then(() => setNote('Link copied.'), () => setNote(linkFor(l)))}>Copy</button>
          <button type="button" className="gd-link" onClick={() => erase(l)}>{asking === l.id ? 'Delete for good?' : 'Delete'}</button>
        </div>
      ))}
      <p className="gd-status" role="status">{note}</p>
    </Part>
  )
}
