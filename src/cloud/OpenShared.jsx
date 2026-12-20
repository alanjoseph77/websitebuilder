import React, { lazy, useCallback, useEffect, useState } from 'react'
import { openShared } from './share'
import { openGift } from './gift'
import { fromShare } from '../garden/surprise'

const Garden = lazy(() => import('../garden/Garden'))
const Museum = lazy(() => import('../museum/Museum'))

const SORRY = {
  offline: ['We could not reach it', 'Check your connection, then try again.'],
  gone: ['This surprise is no longer here', 'It may have been taken down, or part of the link is missing. Ask for the link again.'],
  locked: ['This link looks incomplete', 'Part of it is missing. Ask for the link again, and copy all of it.'],
  refused: ['This surprise could not be opened', 'Please try again in a little while.'],
}

/** Fetches and unlocks a shared link, then opens the garden or the museum with it. */
export default function OpenShared({ kind, id, lock, onExit, onMake }) {
  const [box, setBox] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      if (!id || !lock) throw Object.assign(new Error(), { kind: 'locked' })
      // walk links live in the Realtime Database; older and museum links in Firestore
      const s = kind === 'museum' ? await openShared(id, lock) : await openGift(id, lock).catch((e) => { if (e.kind === 'gone' || e.kind === 'refused') return openShared(id, lock).catch(() => { throw e }); throw e })
      if (s.kind === 'museum') setBox({ museum: { id, key: lock, data: s.data, photos: await Promise.all(Array.from({ length: 9 }, (_, i) => s.photo(i))) } })
      else setBox({ gift: fromShare(s.data), photo: s.photo })
    } catch (e) { setError(SORRY[e.kind] ? e.kind : 'refused') }
  }, [id, lock])
  useEffect(() => { load() }, [load])

  if (box?.museum) return <Museum shared={box.museum} onExit={onExit} />
  if (box) return <Garden gift={box.gift} photo={box.photo} onExit={onExit} onMake={onMake} />

  const button = { font: 'inherit', fontWeight: 600, padding: '12px 24px', borderRadius: 999, cursor: 'pointer', border: '1px solid rgba(241,236,247,.3)', background: 'transparent', color: '#f1ecf7' }
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'linear-gradient(#02030c, #1b2a55)', color: '#f1ecf7', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', fontFamily: 'Figtree, system-ui, sans-serif', lineHeight: 1.5 }}>
      {error ? (
        <div role="alert" style={{ maxWidth: 380 }}>
          <h1 style={{ fontSize: 26, lineHeight: 1.2, marginBottom: 10 }}>{SORRY[error][0]}</h1>
          <p style={{ opacity: 0.8, marginBottom: 24 }}>{SORRY[error][1]}</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {(error === 'offline' || error === 'refused') && <button type="button" onClick={load} style={{ ...button, background: '#ffc97a', color: '#2a1a04', borderColor: '#ffc97a' }}>Try again</button>}
            <button type="button" onClick={onExit} style={button}>Go to the site</button>
          </div>
        </div>
      ) : <p role="status">{kind === 'museum' ? 'Opening the museum…' : 'Lighting the lanterns…'}</p>}
    </div>
  )
}
