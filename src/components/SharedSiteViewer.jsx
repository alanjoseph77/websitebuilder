import React, { useState, useEffect } from 'react'
import { BuilderProvider, useBuilder } from '../context/BuilderContext'
import ElementRenderer from './ElementRenderer'
import ScrollReveal from './ScrollReveal'
import { generateThemeCSS, generateCSSForElements } from '../utils/styleUtils'
import { Flame, Sparkles, X, ArrowLeft, Smartphone, Monitor } from 'lucide-react'

function SharedSiteContent({ onRemix, onExit, projectName }) {
  const { currentPage, state } = useBuilder()
  const elements = currentPage?.elements || []

  const allElements = state?.pages?.reduce((acc, page) => [...acc, ...page.elements], []) || []
  const themeCss = generateThemeCSS(state?.theme)
  const elementsCss = generateCSSForElements(allElements, state?.components || [])
  const css = `${themeCss}\n${elementsCss}`

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: currentPage?.canvasBg || '#ffffff',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      position: 'relative',
      overflowX: 'hidden',
    }}>
      {/* Injected Theme and Element CSS */}
      <style>{css}</style>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; padding: 0; overflow-x: hidden; }
        @keyframes floatIn { from { opacity: 0; transform: translate(-50%, 14px); } to { opacity: 1; transform: translate(-50%, 0); } }
      `}</style>

      {/* Render Current Page Elements */}
      <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {elements.length === 0 ? (
          <div style={{ padding: '80px 20px', textAlign: 'center', color: '#9ca3af' }}>
            This page has no content yet.
          </div>
        ) : (
          elements.map((el) => (
            <ScrollReveal key={el.id} animation={el.props?.animation}>
              <ElementRenderer element={el} isPreview={true} />
            </ScrollReveal>
          ))
        )}
      </main>

      {/* Floating Bottom Badge */}
      <aside 
        aria-label="Shared Site Controls"
        style={{
          position: 'fixed',
          bottom: 'max(16px, env(safe-area-inset-bottom, 16px))',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '6px 14px',
          background: 'rgba(17, 24, 39, 0.92)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderRadius: '36px',
          boxShadow: '0 12px 36px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.12)',
          color: '#ffffff',
          fontSize: '0.82rem',
          maxWidth: 'calc(100vw - 24px)',
          animation: 'floatIn 0.3s ease-out',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700' }}>
          <Flame size={16} style={{ color: '#ef4444' }} />
          <span>Site<span style={{ color: '#60a5fa' }}>Forge</span></span>
        </div>

        <span style={{ opacity: 0.3, userSelect: 'none' }}>|</span>

        <span style={{ color: '#d1d5db', fontSize: '0.78rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>
          {projectName || 'Live Preview'}
        </span>

        <button
          onClick={() => onRemix?.(state || project)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '7px 14px',
            background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '20px',
            fontSize: '0.78rem',
            fontWeight: '700',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(37, 99, 235, 0.35)',
            whiteSpace: 'nowrap',
            transition: 'transform 0.15s ease',
          }}
          onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.03)'}
          onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          title="Make a copy in SiteForge to customize"
        >
          <Sparkles size={13} /> Edit / Remix Copy
        </button>

        <button
          onClick={onExit}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#9ca3af',
            padding: '4px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            transition: 'color 0.2s',
          }}
          title="Exit to SiteForge Home"
          onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#9ca3af'}
        >
          <X size={15} />
        </button>
      </aside>
    </div>
  )
}

export default function SharedSiteViewer({ project, onRemix, onExit }) {
  // a shared site shows its own name and description in the browser tab
  useEffect(() => {
    const site = project?.theme?.site
    if (!site) return
    const before = document.title
    if (site.name) document.title = site.name
    const meta = document.querySelector('meta[name="description"]'), oldDesc = meta?.getAttribute('content')
    if (meta && site.description) meta.setAttribute('content', site.description)
    return () => { document.title = before; if (meta && oldDesc != null) meta.setAttribute('content', oldDesc) }
  }, [project])
  if (!project) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', fontFamily: 'sans-serif', flexDirection: 'column', gap: '16px' }}>
        <p style={{ color: '#6b7280' }}>Invalid or broken share link.</p>
        <button onClick={onExit} style={{ padding: '8px 16px', background: '#3b82f6', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          Go to SiteForge
        </button>
      </div>
    )
  }

  return (
    <BuilderProvider initialProject={project} initialPreviewMode={true}>
      <SharedSiteContent onRemix={onRemix} onExit={onExit} projectName={project.name} />
    </BuilderProvider>
  )
}
