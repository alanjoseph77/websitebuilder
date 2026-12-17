import React, { useEffect, useRef } from 'react'
import { startMuseum } from './startMuseum'
import './museum.css'

/**
 * Full-screen 3D celebration museum (wedding, birthday, mother-to-be).
 * Props:
 *   onExit — called when the visitor taps "Back to site".
 *   shared — a museum opened from a link ({ id, key, data, photos }); leave empty for your own.
 */
export default function Museum({ draft, initialConfig, shared, onExit }) {
  const ref = useRef(null)
  const exitRef = useRef(onExit)
  exitRef.current = onExit

  useEffect(() => {
    const dispose = startMuseum(ref.current, { 
      draft, initialConfig, shared,
      onExit: () => exitRef.current && exitRef.current() 
    })
    return () => dispose()
  }, [draft, initialConfig, shared])

  return <div ref={ref} className="museum-root" />
}