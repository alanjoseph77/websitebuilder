import React, { useEffect, useState } from 'react'
import { createMuseum, museums, replies } from './library'
import './library.css'

function summaryOf(item) {
  const c = item?.config
  if (!c) return 'Ready to personalize'
  const theme = c.theme === 'birthday' ? 'Birthday' : c.theme === 'baby' ? 'Mother-to-be' : 'Wedding'
  const title = c.theme === 'wedding' ? `${c.name1 || 'Arjun'} & ${c.name2 || 'Meera'}` : (c.name1 || item.name)
  return [theme, title, c.date].filter(Boolean).join(' · ')
}

export default function MuseumLibrary({onOpen,onExit}) {
  const [items,setItems]=useState(null), [name,setName]=useState(''), [busy,setBusy]=useState(false)
  const [error,setError]=useState(''), [responses,setResponses]=useState({})
  useEffect(()=>{ museums().then(setItems).catch(()=>setError('Could not open your saved museums. Please check browser storage.')) },[])
  async function create(e) {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    try { onOpen(await createMuseum(name.trim())) } catch {setError('Could not create this museum. Please try again.');setBusy(false)}
  }
  async function show(item) {
    setResponses(old=>({...old,[item.id]:null}))
    try { const result=await replies(item);setResponses(old=>({...old,[item.id]:result})) }
    catch { setResponses(old=>({...old,[item.id]:'Could not load replies. Please try again.'})) }
  }
  return <main className="museum-library"><section><button onClick={onExit}>Back to site</button>
    <h1>My museums</h1><p>Your museums and RSVP lists are saved in this browser.</p>
    <form onSubmit={create}><label htmlFor="museum-name">New museum name</label><input id="museum-name" required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Meera’s birthday"/><button disabled={busy || !items}>Create museum</button></form>
    {error && <p role="alert">{error}</p>}
    <h2>Saved museums</h2>{items===null ? <p>Loading museums…</p> : !items.length && <p>Your first museum will appear here.</p>}
    {items?.map(item=><article key={item.id}><h3>{item.name}</h3><p className="museum-meta">{summaryOf(item)}</p><div className="museum-actions"><button onClick={()=>onOpen(item)}>Open museum</button> <button onClick={()=>show(item)}>View RSVPs</button></div>
    {item.id in responses && <div className="museum-rsvps" aria-live="polite">{responses[item.id]===null?'Loading replies…':typeof responses[item.id]==='string'?responses[item.id]:responses[item.id].length ? <><p>{responses[item.id].filter(r=>r.attending).length} attending · {responses[item.id].filter(r=>!r.attending).length} declined</p><ul>{responses[item.id].map((r,i)=><li key={i}>{r.name} — {r.attending?'Attending':'Declined'}</li>)}</ul></>:'No replies yet.'}</div>}</article>)}</section></main>
}
