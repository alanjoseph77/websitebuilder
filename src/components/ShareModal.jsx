import React, { useState, useEffect } from 'react'
import { Share2, Copy, Check, ExternalLink, Globe, Smartphone, X, AlertTriangle, MessageSquare, Twitter, Sparkles } from 'lucide-react'
import { generateShareUrl } from '../utils/shareUtils'

export default function ShareModal({ project, onClose }) {
  const [shareUrl, setShareUrl] = useState('')
  const [sizeKb, setSizeKb] = useState(0)
  const [isLarge, setIsLarge] = useState(false)
  const [copied, setCopied] = useState(false)
  const [generating, setGenerating] = useState(true)
  const [hasNativeShare, setHasNativeShare] = useState(false)

  useEffect(() => {
    setHasNativeShare(typeof navigator !== 'undefined' && !!navigator.share)

    let mounted = true
    async function createLink() {
      setGenerating(true)
      try {
        const res = await generateShareUrl(project)
        if (mounted) {
          setShareUrl(res.url)
          setSizeKb(res.sizeKb)
          setIsLarge(res.isLarge)
        }
      } catch (err) {
        console.error('Error generating link:', err)
      } finally {
        if (mounted) setGenerating(false)
      }
    }

    if (project) createLink()

    return () => { mounted = false }
  }, [project])

  const handleCopy = async () => {
    if (!shareUrl) return
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl)
      } else {
        const input = document.getElementById('share-url-input')
        if (input) {
          input.select()
          document.execCommand('copy')
        }
      }
      setCopied(true)
      setTimeout(() => setCopied(false), 2600)
    } catch (e) {
      alert('Could not copy automatically. Please select and copy the link text.')
    }
  }

  const handleNativeShare = async () => {
    if (!navigator.share || !shareUrl) return
    try {
      await navigator.share({
        title: project?.name || 'Website built with SiteForge',
        text: `Check out "${project?.name || 'My Website'}" built with SiteForge!`,
        url: shareUrl,
      })
    } catch {
      // User cancelled share
    }
  }

  const handleWhatsAppShare = () => {
    const text = `Check out my new website "${project?.name || 'My Website'}" built with SiteForge: ${shareUrl}`
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  const handleTwitterShare = () => {
    const text = `Check out my new website "${project?.name || 'My Website'}" built with SiteForge! #webdesign #siteforge`
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`, '_blank', 'noopener')
  }

  return (
    <div 
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.18s ease-out',
      }}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '20px',
          width: '100%',
          maxWidth: '520px',
          padding: '24px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.3)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
            }}>
              <Share2 size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800', color: '#111827', letterSpacing: '-0.3px' }}>
                Share Live Website
              </h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.85rem', color: '#6b7280' }}>
                Anyone with this link can view <strong style={{ color: '#111827' }}>{project?.name || 'your site'}</strong>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: '#f3f4f6',
              border: 'none',
              borderRadius: '50%',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#6b7280',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            title="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Info card */}
        <div style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '12px 14px',
          fontSize: '0.82rem',
          color: '#475569',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          <Globe size={18} style={{ color: '#3b82f6', flexShrink: 0 }} />
          <span>This site is packed into a shareable link. No login or account required for visitors to view on any phone or computer!</span>
        </div>

        {/* Link Box */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '0.78rem', fontWeight: '700', color: '#374151', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Shareable Web Link
          </label>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: '#f1f5f9',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '6px 8px 6px 12px',
          }}>
            <input 
              id="share-url-input"
              type="text" 
              readOnly 
              value={generating ? 'Generating instant link…' : shareUrl}
              onClick={(e) => e.target.select()}
              style={{
                flex: 1,
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '0.82rem',
                color: '#1e293b',
                fontFamily: 'monospace',
                textOverflow: 'ellipsis',
              }}
            />
            <button
              onClick={handleCopy}
              disabled={generating || !shareUrl}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                background: copied ? '#10b981' : '#3b82f6',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                flexShrink: 0,
                boxShadow: copied ? '0 2px 8px rgba(16, 185, 129, 0.3)' : '0 2px 8px rgba(59, 130, 246, 0.25)',
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            onClick={() => window.open(shareUrl, '_blank', 'noopener')}
            disabled={!shareUrl}
            style={{
              flex: 1,
              minWidth: '130px',
              padding: '10px 14px',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: '600',
              color: '#334155',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              transition: 'background 0.2s',
            }}
          >
            <ExternalLink size={14} /> Test Live Preview
          </button>

          {hasNativeShare && (
            <button
              onClick={handleNativeShare}
              disabled={!shareUrl}
              style={{
                flex: 1,
                minWidth: '130px',
                padding: '10px 14px',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '10px',
                fontSize: '0.82rem',
                fontWeight: '600',
                color: '#2563eb',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Smartphone size={14} /> Share via Phone App
            </button>
          )}

          <button
            onClick={handleWhatsAppShare}
            disabled={!shareUrl}
            style={{
              padding: '10px 14px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: '600',
              color: '#059669',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
            title="Share on WhatsApp"
          >
            <MessageSquare size={14} /> WhatsApp
          </button>
        </div>

        {isLarge && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.75rem', color: '#b45309', background: '#fffbeb', padding: '8px 12px', borderRadius: '8px', border: '1px solid #fde68a' }}>
            <AlertTriangle size={15} style={{ flexShrink: 0 }} />
            <span>Note: This site has large embedded assets. If links are too long on some messaging apps, consider using image URLs instead of heavy local image uploads.</span>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #f1f5f9', paddingTop: '14px', fontSize: '0.75rem', color: '#94a3b8' }}>
          <span>Link size: {sizeKb} KB (Gzip compressed)</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#64748b' }}>
            <Sparkles size={12} style={{ color: '#3b82f6' }} /> Unlimited free sharing
          </span>
        </div>
      </div>
    </div>
  )
}
