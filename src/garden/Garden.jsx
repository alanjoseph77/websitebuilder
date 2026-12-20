import React, { useEffect, useMemo, useRef, useState } from 'react'
import { startGarden } from './startGarden'
import Editor from './Editor'
import { EllipsisVertical, Images, MapPin, X } from 'lucide-react'
import { artImage } from './art'
import { SCREEN_AT, forWalking, loadDraft, loadPhotos, saveDraft, savePhotos } from './surprise'
import { loadImage } from '../cloud/share'
import './garden.css'

const FONTS_HREF = 'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;1,9..144,300&family=Nunito+Sans:opsz,wght@6..12,400;6..12,500;6..12,600&display=swap'
const isTouch = () => window.matchMedia('(pointer:coarse)').matches

// what the 3D house needs to know; the words themselves stay here in React
/* what the photo screen plays: its pictures, the words at the end and who it is for */
const screenOf = (w) => ({ ...(w.screen || {}), on: !!(w.screen && w.screen.on), name: w.to })
const roomOf = ({ house }) => ({ ...house, gifts: house.gifts.length, wishes: house.wishes.length, frames: house.frames.map((f) => ({ art: f.art, img: null })) })

// the stops of the guided walk, in order, and what the card says at each
const PLACES = {
  tree: { name: 'The blossom tree', short: 'the blossom tree', going: 'Walking to the blossom tree', here: 'It all begins at this tree on the island. Look up.' },
  deck: { name: 'The fireworks', short: 'the fireworks', going: 'Walking to the firecrackers', here: 'The firecrackers are lit. Look up at the sky.', done: 'What a sky. There is more to see.', wait: 'Watch the sky…' },
  screen: { name: 'The photo screen', short: 'the photo screen', going: 'Walking to the photo screen', here: 'Your photos are playing on the screen.', done: 'Your photo show is over. One more surprise is waiting.', wait: 'Watch the screen…' },
  house: { name: 'The little house', short: 'the little house', going: 'Walking to the little house', here: 'Something is waiting inside. Tap the gifts and the pictures.' },
}

const ACTIONS = {
  mail: (f) => (f.again ? 'Read it again' : 'Open the letter box'),
  fuse: (f) => (f.again ? 'Light them again' : 'Light the firecrackers'),
  gift: () => 'Open the gift',
  jar: () => 'Pick a wish',
  frame: () => 'Look closer',
  flowers: () => 'Shake the flowers',
  record: (f) => (f.playing ? 'Stop the music' : 'Play the music'),
  cake: (f) => (f.lit ? 'Blow out the candles' : 'Light the candles'),
  candles: (f) => (f.lit ? 'Blow out the candles' : 'Light the candles'),
}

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
 *   photo   for a shared surprise: photo(i) resolves to the picture for frame i, or null
 *   broken  true when the link could not be read (gift is then empty)
 *   edit    open with the writing panel showing
 *   onExit  called by "Back to site"
 *   onMake  called when someone who received a walk wants to make their own
 */
export default function Garden({ gift = null, photo = null, broken = false, edit = false, onExit, onMake }) {
  const host = useRef(null)
  const garden = useRef(null)

  const [draft, setDraft] = useState(loadDraft)
  const walk = useMemo(() => gift || forWalking(draft), [gift, draft])
  const [photos, setPhotos] = useState(() => (gift ? [] : loadPhotos()))
  const [remembered, setRemembered] = useState(true)
  const [preview, setPreview] = useState(false)
  const asGuest = Boolean(gift) || preview

  const [failed, setFailed] = useState(false)
  const [walking, setWalking] = useState(false)
  const [editing, setEditing] = useState(edit && !gift)
  const [note, setNote] = useState(-1)
  const [found, setFound] = useState(0)
  const [letter, setLetter] = useState(false)
  const [focus, setFocus] = useState(null)     // what is being looked at in the house
  const [card, setCard] = useState(null)       // an opened gift or wish
  const [frame, setFrame] = useState(-1)       // a picture being looked at closely
  const [atHouse, setAtHouse] = useState(false)
  const [inside, setInside] = useState(false)
  const [left, setLeft] = useState(0)          // surprises in the house still unopened
  const [surprise, setSurprise] = useState(false)
  const [tour, setTour] = useState(null)       // the photo walk: { index, place, total }
  const [fast, setFast] = useState(false)
  const [showing, setShowing] = useState(false) // fireworks in the sky right now
  const [shown, setShown] = useState(false)
  const [atDeck, setAtDeck] = useState(false)
  const walkRef = useRef(walk)
  walkRef.current = walk
  const [finished, setFinished] = useState(false)
  const [stroll, setStroll] = useState(false)
  const [muted, setMuted] = useState(false)
  const [touch, setTouch] = useState(isTouch)
  const [grain] = useState(makeGrain)
  // the guided walk: which stop, and whether we are there yet; free once it is over
  const [trip, setTrip] = useState(null)       // { i, at }
  const [free, setFree] = useState(false)
  const [screenDone, setScreenDone] = useState(false)
  const [placesOpen, setPlacesOpen] = useState(false)
  const steps = useMemo(() => ['tree', walk.show.on && 'deck', walk.screen?.on && 'screen', walk.house.on && 'house'].filter(Boolean), [walk])
  const stepsRef = useRef(steps)
  stepsRef.current = steps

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
      house: roomOf(walk),
      show: walk.show,
      screen: screenOf(walk),
      snow: walk.season === 'snow',
      on: {
        onNote: (i, n) => { setNote(i); setFound(n) },
        onNoteClose: () => setNote(-1),
        onLetter: () => { garden.current.setPaused(true); setLetter(true) },
        onStroll: setStroll,
        onMuted: setMuted,
        onTouch: () => setTouch(true),
        onFocus: setFocus,
        onHouse: (what) => {
          if (what === 'surprise') { setSurprise(true); setInside(true) }
          else setAtHouse(what === 'near')
        },
        onItem: ({ type, index }) => {
          if (type === 'frame') { garden.current.setPaused(true); setFrame(index); return }
          const { house } = walkRef.current
          setCard({ type, text: (type === 'gift' ? house.gifts : house.wishes)[index] })
        },
        onItemClose: () => setCard(null),
        onLeft: setLeft,
        onTour: setTour,
        onArrive: () => setTrip((t) => (t ? { ...t, at: true } : t)),
        // the screen starts as soon as you come near it, so that counts as being there
        onScreen: (what) => { if (what === 'end') setScreenDone(true); else if (what === 'start') setTrip((t) => (t && stepsRef.current[t.i] === 'screen' ? { ...t, at: true } : t)) },
        onShow: (what) => {
          if (what === 'start') setShowing(true)
          else if (what === 'end') { setShowing(false); setShown(true) }
          else setAtDeck(what === 'near')
        },
      },
    })
    if (!g) { setFailed(true); return undefined }
    garden.current = g
    return () => { garden.current = null; g.dispose() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // December snow fades in or out while the garden stays open
  useEffect(() => { garden.current?.setSnow(walk.season === 'snow') }, [walk.season])
  useEffect(() => { if (!gift) saveDraft(draft) }, [draft, gift])
  useEffect(() => { if (!gift) setRemembered(savePhotos(photos)) }, [photos, gift])
  useEffect(() => {
    if (!surprise) return undefined
    const t = setTimeout(() => setSurprise(false), 3400)
    return () => clearTimeout(t)
  }, [surprise])

  // a shared walk fetches its photos while the visitor is reading the first card
  useEffect(() => {
    if (!gift || !photo) return undefined
    let live = true
    const want = gift.house.frames.map((_, i) => i).concat((gift.screen?.pics || []).map((_, i) => SCREEN_AT + i))
    want.forEach((i) => photo(i).then((src) => {
      if (live && src) setPhotos((p) => { const n = [...p]; n[i] = src; return n })
    }))
    return () => { live = false }
  }, [gift, photo])

  // hang whatever photos have arrived
  const hung = useRef([])
  const hang = () => {
    walk.house.frames.forEach((_, i) => {
      const src = photos[i]
      if (!src || hung.current[i] === src) return
      hung.current[i] = src
      loadImage(src).then((img) => { if (hung.current[i] === src) garden.current?.setPhoto(i, img) }, () => {})
    })
    ;(walk.screen?.on ? walk.screen.pics : []).forEach((_, i) => {
      const k = SCREEN_AT + i, src = photos[k]
      if (!src || hung.current[k] === src) return
      hung.current[k] = src
      loadImage(src).then((img) => { if (hung.current[k] === src) garden.current?.setScreenPhoto(i, img) }, () => {})
    })
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!editing) hang() }, [photos, editing])

  const begin = (guided) => {
    setWalking(true)
    if (guided === 'trip') {
      // the guided walk: the garden leads from stop to stop and waits for Next
      garden.current.setTrip(true); garden.current.setLocked(true); garden.current.start('trip')
      setTrip({ i: 0, at: false }); garden.current.goTo(steps[0])
    } else { setFree(true); garden.current.start(guided) }
  }
  const endTrip = () => { setTrip(null); setFree(true); garden.current?.setLocked(false) }
  const nextStop = () => {
    if (!trip) return
    if (trip.i + 1 < steps.length) { setTrip({ i: trip.i + 1, at: false }); garden.current.goTo(steps[trip.i + 1]); return }
    if (walk.letter || walk.to) { garden.current.setPaused(true); setLetter(true) } else endTrip()
  }
  const goPlace = (t) => { setPlacesOpen(false); garden.current.goTo(t) }

  // back to the first stone with every note sealed again
  const rewind = () => {
    garden.current?.reset({ name: walk.to, noteCount: walk.notes.length, house: roomOf(walk), show: walk.show, screen: screenOf(walk) })
    hung.current = []
    setFocus(null); setCard(null); setFrame(-1); setAtHouse(false); setInside(false); setSurprise(false)
    setTour(null); setShowing(false); setShown(false); setAtDeck(false)
    setWalking(false); setNote(-1); setFound(0); setLetter(false); setFinished(false)
    setTrip(null); setFree(false); setScreenDone(false); setPlacesOpen(false)
    garden.current?.setLocked(false); garden.current?.setTrip(false)
  }
  const openEditor = () => { rewind(); setPreview(false); setEditing(true) }
  const closeEditor = (asPreview) => { rewind(); setEditing(false); setPreview(asPreview) }

  const closeLetter = () => {
    if (trip) endTrip()
    setLetter(false); setFinished(true)
    garden.current.setPaused(false)
    garden.current.showName()
  }
  const readAgain = () => { garden.current.setPaused(true); setLetter(true) }

  const closeFrame = () => { setFrame(-1); garden.current.setPaused(false) }

  const total = walk.notes.length
  const changeSpeed = () => { garden.current.setSpeed(fast ? 1 : 2); setFast(!fast) }
  const photoWalk = () => { if (tour) garden.current.endTour(); else garden.current.startTour() }
  const stop = trip ? steps[trip.i] : null
  const ready = !trip || !trip.at || (stop === 'deck' ? shown : stop === 'screen' ? screenDone : true)
  const nextLabel = trip && (trip.i + 1 < steps.length ? `Next: ${PLACES[steps[trip.i + 1]].short}` : walk.letter ? 'Read your letter' : 'Finish')
  const tripCard = trip && note < 0 && !card && frame < 0 && !letter && !tour ? (
    <TripCard place={PLACES[stop]} index={trip.i} total={steps.length} at={trip.at} ready={ready} next={nextLabel} touch={touch} onNext={nextStop} />
  ) : null
  const places = steps.map((t) => [PLACES[t].name, () => goPlace(t)])
  const freeLine = found < total ? `${found} of ${total} ${total === 1 ? 'note' : 'notes'} found · Places takes you anywhere` : 'Walk anywhere. Places takes you there.'
  const progress = trip ? `Stop ${trip.i + 1} of ${steps.length}: ${PLACES[stop].name}`
    : atDeck && !shown ? 'Light the firecrackers, then look up' : atHouse ? (inside ? (left ? 'Look around, everything opens' : 'You found everything here') : 'Something is waiting inside')
    : freeLine

  return (
    <div className="garden-root">
      <div ref={host} />
      <div className="gd-vignette" aria-hidden="true" />
      <div className="gd-grain" aria-hidden="true" style={grain} />

      {walking && touch && (
        <PhoneControls
          name={walk.to ? `For ${walk.to}` : 'Night Garden Path'}
          progress={trip ? `Stop ${trip.i + 1} of ${steps.length}: ${PLACES[stop].name}`
            : atDeck && !shown ? 'Light the firecrackers' : atHouse ? (inside ? (left ? 'Tap a gift or a picture' : 'You found everything here') : 'Something is waiting inside')
            : found < total ? `${found} of ${total} ${total === 1 ? 'note' : 'notes'} found` : 'Walk anywhere, or tap the pin'}
          quiet={showing} reading={note >= 0 || Boolean(card)} stroll={stroll} fast={fast} locked={Boolean(trip)} trip={tripCard}
          onStick={(x, y) => garden.current?.stick(x, y)} onPlaces={() => setPlacesOpen(true)} onSpeed={changeSpeed}
          onPhotos={atHouse && inside && walk.house.frames.length > 0 ? photoWalk : null}
          main={focus && focus.type !== 'frame' && !card && note < 0 ? [ACTIONS[focus.type](focus), () => garden.current.use()]
            : atHouse && inside && !stroll && left > 0 ? ['Show me more', () => garden.current.showNext()] : null}
          menu={[
            [muted ? 'Turn sound on' : 'Turn sound off', () => garden.current.setMuted(!muted)],
            free && !atHouse && ['Jump', () => garden.current.jump()],
            finished && walk.letter && ['Read the letter', readAgain],
            gift && finished && ['Make one yourself', onMake],
            !asGuest && ['Make it for someone', openEditor],
            preview ? ['Back to editing', openEditor] : ['Back to site', onExit],
          ].filter(Boolean)}
          tour={tour && frame < 0 ? {
            caption: walk.house.frames[tour.index].caption || 'Picture', place: tour.place, total: tour.total,
            go: (d) => garden.current.tourTo(tour.place + d), larger: () => { garden.current.setPaused(true); setFrame(tour.index) }, stop: photoWalk,
          } : null}
        >
          {note >= 0 && walk.notes[note] && <NoteCard key={note} text={walk.notes[note]} touch onClose={() => garden.current.closeNote()} />}
          {card && <NoteCard text={card.text} touch action={card.type === 'gift' ? 'Thank you' : 'Put it back'} onClose={() => garden.current.closeNote()} />}
        </PhoneControls>
      )}

      {walking && !touch && (
        <>
          <header className={`gd-top${showing ? ' gd-quiet' : ''}`}>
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

          <footer className={`gd-low${showing ? ' gd-quiet' : ''}`}>
            {note >= 0 && walk.notes[note] && (
              <NoteCard key={note} text={walk.notes[note]} onClose={() => garden.current.closeNote()} />
            )}
            {card && <NoteCard text={card.text} action={card.type === 'gift' ? 'Thank you' : 'Put it back'} onClose={() => garden.current.closeNote()} />}
            {focus && !card && note < 0 && frame < 0 && (
              <button type="button" className="gd-main gd-act" onClick={(e) => { garden.current.use(); e.currentTarget.blur() }}>
                {ACTIONS[focus.type](focus)} <kbd>E</kbd>
              </button>
            )}
            {tour && frame < 0 && (
              <div className="gd-tour" role="status">
                <p>{walk.house.frames[tour.index].caption || 'Picture'}<small>{tour.place + 1} of {tour.total}</small></p>
                <div className="gd-row">
                  <button type="button" className="gd-pill" disabled={!tour.place} onClick={() => garden.current.tourTo(tour.place - 1)}>Back</button>
                  <button type="button" className="gd-pill" onClick={() => { garden.current.setPaused(true); setFrame(tour.index) }}>Larger</button>
                  <button type="button" className="gd-pill" onClick={() => garden.current.tourTo(tour.place + 1)}>{tour.place + 1 < tour.total ? 'Next' : 'Finish'}</button>
                </div>
              </div>
            )}
            {tripCard}
            <div className="gd-ctl">
              <div className="gd-row">
                {free && <button type="button" className="gd-pill" aria-expanded={placesOpen} onClick={(e) => { setPlacesOpen(!placesOpen); e.currentTarget.blur() }}>Places</button>}
                {free && stroll && <button type="button" className="gd-pill" onClick={(e) => { garden.current.setStroll(false); e.currentTarget.blur() }}>Stop</button>}
                {atHouse && inside && walk.house.frames.length > 0 && (
                  <button type="button" className="gd-pill" aria-pressed={Boolean(tour)} onClick={(e) => { photoWalk(); e.currentTarget.blur() }}>{tour ? 'Stop photo walk' : 'Photo walk'}</button>
                )}
                {atHouse && inside && left > 0 && !card && !tour && (
                  <button type="button" className="gd-pill" onClick={(e) => { garden.current.showNext(); e.currentTarget.blur() }}>Show me something</button>
                )}
                <button type="button" className="gd-pill" aria-pressed={fast} aria-label="Walk twice as fast" onClick={(e) => { changeSpeed(); e.currentTarget.blur() }}>2x speed</button>
                <button type="button" className="gd-pill" onClick={(e) => { garden.current.setMuted(!muted); e.currentTarget.blur() }}>{muted ? 'Sound off' : 'Sound on'}</button>
              </div>
            </div>
            <p className="gd-hint" hidden={Boolean(tour)}>
              {trip ? 'Drag to look around. The walk takes you to each surprise.'
                : atHouse ? 'Click the gifts, the pictures or anything else. E opens what you look at.'
                : 'WASD walks, drag or click to look, Space jumps. Places takes you anywhere.'}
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
        <Editor draft={draft} setDraft={setDraft} photos={photos} setPhotos={setPhotos} remembered={remembered} canWalk={!failed} onPreview={() => closeEditor(true)} onClose={() => closeEditor(false)} />
      )}

      {placesOpen && walking && <Places places={places} onClose={() => setPlacesOpen(false)} />}
      {surprise && <p className="gd-surprise" role="status">Surprise!</p>}
      {frame >= 0 && <Picture walk={walk} photos={photos} index={frame} onMove={setFrame} onClose={closeFrame} />}
      {letter && <Letter walk={walk} onClose={closeLetter} />}

    </div>
  )
}

function StartCard({ walk, gift, broken, failed, touch, onBegin, onEdit, onExit, exitLabel }) {
  const title = gift && walk.to ? `${walk.to}, this is for you` : 'Night Garden Path'
  let line = 'Hide notes along a lantern-lit path and send it to your favourite person.'
  if (broken) line = 'This surprise link looks incomplete, so its notes could not be opened. Ask for the link again, or look around the garden.'
  else if (gift) {
    const who = walk.from || 'Someone'
    line = `${who} made this walk for you. It takes you to each surprise, one by one. Turn the sound on and tap Next when you are ready to move on.`
  }

  return (
    <section className="gd-start" aria-labelledby="gd-title">
      <span className="gd-moon" aria-hidden="true" />
      <h1 id="gd-title">{title}</h1>
      <p>{line}</p>
      {!touch && !failed && (
        <ul className="gd-keys" aria-label="Controls">
          <li><kbd>Mouse</kbd> look round</li><li><kbd>WASD</kbd> walk</li><li><kbd>M</kbd> mute</li>
        </ul>
      )}
      {failed && <p className="gd-err">This browser could not start 3D graphics, so the garden cannot be drawn here. Try a recent version of Chrome, Safari or Edge.</p>}
      {gift ? (
        !failed && (
          <>
            <button type="button" className="gd-main" onClick={() => onBegin('trip')}>Start the walk <span aria-hidden="true">→</span></button>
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

/**
 * Everything on a phone screen while walking, kept to the edges so the garden stays in view:
 * a line of text and a menu at the top; a joystick and two or three round buttons at the bottom.
 * While something is being read or looked at, the controls step aside for it.
 */
function PhoneControls({ name, progress, quiet, reading, stroll, fast, locked, trip, onStick, onPlaces, onSpeed, onPhotos, main, menu, tour, children }) {
  const [open, setOpen] = useState(false)
  const [tip, setTip] = useState(true)
  useEffect(() => { const t = setTimeout(() => setTip(false), 7000); return () => clearTimeout(t) }, [])
  const away = reading || tour
  return (
    <div className={`gd-phone${quiet ? ' gd-quiet' : ''}`}>
      <header>
        <p aria-live="polite"><strong>{name}</strong><span>{progress}</span></p>
        <button type="button" className="gd-round" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <EllipsisVertical />}</button>
      </header>
      {open && (
        <>
          <div className="gd-menuback" onPointerDown={() => setOpen(false)} />
          <div className="gd-menu">
            {menu.map(([label, act]) => <button key={label} type="button" onClick={() => { setOpen(false); act() }}>{label}</button>)}
          </div>
        </>
      )}

      <footer>
        {children}
        {tour && (
          <div className="gd-strip" role="status">
            <p>{tour.caption}<small>{tour.place + 1} of {tour.total}</small></p>
            <button type="button" className="gd-round" aria-label="Stop the photo walk" onClick={tour.stop}><X /></button>
            <div>
              <button type="button" disabled={!tour.place} onClick={() => tour.go(-1)}>Back</button>
              <button type="button" onClick={tour.larger}>Larger</button>
              <button type="button" onClick={() => tour.go(1)}>{tour.place + 1 < tour.total ? 'Next' : 'Finish'}</button>
            </div>
          </div>
        )}
        {!away && locked && trip}
        {!away && locked && main && <button type="button" className="gd-main gd-trip-act" onClick={main[1]}>{main[0]}</button>}
        {!away && !locked && (
          <>
            {tip && <p className="gd-tip">Joystick walks. Drag anywhere to look. The pin takes you places.</p>}
            <div className={`gd-bar${stroll ? ' gd-calm' : ''}`}>
              <Joystick onMove={onStick} />
              <div className="gd-side">
                {main && <button type="button" className="gd-main" onClick={main[1]}>{main[0]}</button>}
                <div>
                  {onPhotos && <button type="button" className="gd-round" aria-label="Photo walk" onClick={onPhotos}><Images /></button>}
                  <button type="button" className="gd-round" aria-label="Walk twice as fast" aria-pressed={fast} onClick={onSpeed}>2x</button>
                  <button type="button" className="gd-round" aria-label="Places" onClick={onPlaces}><MapPin /></button>
                </div>
              </div>
            </div>
          </>
        )}
      </footer>
    </div>
  )
}

/** The one walking control on a phone: push to walk, push sideways to turn. */
function Joystick({ onMove }) {
  const base = useRef(null)
  const knob = useRef(null)
  const held = useRef(null)
  const move = (e) => {
    if (held.current !== e.pointerId) return
    const r = base.current.getBoundingClientRect(), reach = r.width * 0.36
    let x = (e.clientX - r.left - r.width / 2) / reach, y = (e.clientY - r.top - r.height / 2) / reach
    const far = Math.hypot(x, y)
    if (far > 1) { x /= far; y /= far }
    knob.current.style.transform = `translate(${x * reach}px, ${y * reach}px)`
    // a small dead spot in the middle, so a resting thumb does not creep
    if (far < 0.14) onMove(0, 0); else onMove(x, y)
  }
  const letGo = (e) => {
    if (held.current !== e.pointerId) return
    held.current = null
    knob.current.style.transform = ''
    onMove(0, 0)
  }
  // let go if the joystick disappears while held
  useEffect(() => () => onMove(0, 0), []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      ref={base} className="gd-stick" role="img" aria-label="Joystick: push to walk"
      onPointerDown={(e) => { if (held.current !== null) return; held.current = e.pointerId; e.currentTarget.setPointerCapture?.(e.pointerId); move(e) }}
      onPointerMove={move} onPointerUp={letGo} onPointerCancel={letGo} onLostPointerCapture={letGo}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={knob} className="gd-knob" />
    </div>
  )
}

/** One stop of the guided walk: where we are going, or what is here and the button to move on. */
function TripCard({ place, index, total, at, ready, next, touch, onNext }) {
  return (
    <div className={`gd-trip${touch ? ' gd-trip-phone' : ''}`} role="status" aria-live="polite">
      <small>Stop {index + 1} of {total}</small>
      <strong>{at ? place.name : place.going}{at ? '' : <span className="gd-dots" aria-hidden="true">…</span>}</strong>
      {at && <p>{ready && place.done ? place.done : place.here}</p>}
      {at && (ready
        ? <button type="button" className="gd-main" onClick={(e) => { onNext(); e.currentTarget.blur() }}>{next} <span aria-hidden="true">→</span></button>
        : <p className="gd-wait">{place.wait}</p>)}
    </div>
  )
}

/** Free walking: tap a place and the garden walks you there. */
function Places({ places, onClose }) {
  useEffect(() => { const esc = (e) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc) }, [onClose])
  return (
    <div className="gd-shade gd-places-back" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="gd-places" role="dialog" aria-modal="true" aria-label="Places">
        <h2>Take me to</h2>
        {places.map(([label, go]) => <button key={label} type="button" onClick={go}><MapPin aria-hidden="true" />{label}</button>)}
        <button type="button" className="gd-link" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}

function NoteCard({ text, touch, action = 'Keep walking', onClose }) {
  return (
    <div className="gd-note" role="status">
      <p>{text}</p>
      <button type="button" onClick={onClose}>{action} {!touch && <kbd>E</kbd>}</button>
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
        <p>{walk.letter || 'Thank you for walking with me tonight. Stay as long as you like.'}</p>
        {walk.from && <p className="gd-sign">{walk.from}</p>}
        <button ref={btn} type="button" onClick={onClose}>Look up</button>
      </article>
    </div>
  )
}

/** A picture from the wall, held up close. */
function Picture({ walk, photos, index, onMove, onClose }) {
  const { frames } = walk.house
  const btn = useRef(null)
  const move = (d) => onMove((index + d + frames.length) % frames.length)
  const keys = useRef(null)
  keys.current = (e) => {
    if (e.key === 'Escape') onClose()
    if (e.key === 'ArrowRight') move(1)
    if (e.key === 'ArrowLeft') move(-1)
  }
  useEffect(() => {
    btn.current.focus({ preventScroll: true })
    const f = (e) => keys.current(e)
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])
  const { art, caption } = frames[index]
  return (
    <div className="gd-shade" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <figure className="gd-picture" role="dialog" aria-modal="true" aria-label={caption || 'Picture'}>
        <img src={photos[index] || artImage(art)} alt={caption} />
        {caption && <figcaption>{caption}</figcaption>}
        <div className="gd-row">
          {frames.length > 1 && <button type="button" className="gd-pill" onClick={() => move(-1)}>Previous</button>}
          <button ref={btn} type="button" className="gd-pill" onClick={onClose}>Close</button>
          {frames.length > 1 && <button type="button" className="gd-pill" onClick={() => move(1)}>Next</button>}
        </div>
      </figure>
    </div>
  )
}
