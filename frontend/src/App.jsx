import { useState, useRef, useCallback } from 'react'

const API_BASE = import.meta.env.VITE_API_URL || ''

/* ─── Icons ─────────────────────────────────────────────────── */
const IconUpload   = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
const IconMail     = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 01-2.06 0L2 7"/></svg>
const IconFile     = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
const IconCheck    = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
const IconX        = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
const IconSparkles = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 01-1.275 1.275L3 12l5.813 1.912a2 2 0 011.275 1.275L12 21l1.912-5.813a2 2 0 011.275-1.275L21 12l-5.813-1.912a2 2 0 01-1.275-1.275L12 3z"/></svg>

/* ─── Spinner ───────────────────────────────────────────────── */
function Spinner() {
  return (
    <span style={{
      width: 18, height: 18, border: '2.5px solid rgba(255,255,255,0.3)',
      borderTop: '2.5px solid #fff', borderRadius: '50%',
      display: 'inline-block',
      animation: 'spin 0.75s linear infinite',
    }} />
  )
}

/* ─── StepBadge ─────────────────────────────────────────────── */
function StepBadge({ n, active, done }) {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'DM Serif Display, serif', fontSize: 15, fontWeight: 400,
      background: done ? 'var(--copper)' : active ? 'var(--ink)' : 'var(--cream)',
      color: done || active ? '#fff' : 'var(--mist)',
      border: `2px solid ${done ? 'var(--copper)' : active ? 'var(--ink)' : 'var(--border)'}`,
      transition: 'all 0.3s ease',
    }}>
      {done ? <IconCheck /> : n}
    </div>
  )
}

/* ─── Main App ──────────────────────────────────────────────── */
export default function App() {
  const [file, setFile]         = useState(null)
  const [email, setEmail]       = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [status, setStatus]     = useState('idle') // idle | loading | success | error
  const [result, setResult]     = useState(null)
  const [error, setError]       = useState('')
  const fileInputRef            = useRef(null)

  const step = file ? (email ? 3 : 2) : 1

  /* ── File handling ── */
  const handleFile = useCallback((f) => {
    if (!f) return
    const ext = f.name.split('.').pop().toLowerCase()
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      setError('Only .csv, .xlsx, and .xls files are supported.')
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      setError('File exceeds the 10 MB limit.')
      return
    }
    setError('')
    setFile(f)
  }, [])

  const onDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }, [handleFile])

  const onDragOver = (e) => { e.preventDefault(); setDragOver(true) }
  const onDragLeave = () => setDragOver(false)

  /* ── Submit ── */
  const handleSubmit = async () => {
    if (!file || !email) return
    setStatus('loading'); setError(''); setResult(null)

    const form = new FormData()
    form.append('file', file)
    form.append('recipient_email', email)

    try {
      const res = await fetch(`${API_BASE}/api/v1/analyse`, { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || `Server error ${res.status}`)
      }
      setResult(data)
      setStatus('success')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  const reset = () => {
    setFile(null); setEmail(''); setStatus('idle')
    setResult(null); setError('')
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  /* ── Render ── */
  return (
    <div style={{ minHeight: '100vh', background: 'var(--paper)', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <header style={{
        borderBottom: '1px solid var(--border)', padding: '0 40px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 64, background: 'var(--paper)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 36, height: 36, background: 'var(--ink)', borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{ color: '#fff', fontSize: 18 }}>𝑹</span>
          </div>
          <div>
            <div style={{ fontFamily: 'DM Serif Display, serif', fontSize: 17, letterSpacing: '-0.3px', lineHeight: 1.2 }}>
              Rabbitt AI
            </div>
            <div style={{ fontSize: 11, color: 'var(--mist)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Sales Insight Automator
            </div>
          </div>
        </div>
        <a
          href={`${API_BASE}/docs`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: 13, color: 'var(--copper)', textDecoration: 'none',
            border: '1px solid var(--copper)', borderRadius: 6,
            padding: '5px 14px', fontWeight: 500,
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => { e.target.style.background = 'var(--copper)'; e.target.style.color = '#fff' }}
          onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--copper)' }}
        >
          API Docs ↗
        </a>
      </header>

      {/* Hero */}
      <div style={{
        background: 'var(--ink)', color: '#fff', padding: '56px 40px 52px',
        textAlign: 'center', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 39px, #fff 39px, #fff 40px), repeating-linear-gradient(90deg, transparent, transparent 39px, #fff 39px, #fff 40px)',
        }} />
        <div style={{ position: 'relative', animation: 'fadeUp 0.6s ease both' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'rgba(181,85,10,0.2)', color: 'var(--copper-light)',
            border: '1px solid rgba(181,85,10,0.3)',
            borderRadius: 20, padding: '4px 14px', fontSize: 12,
            letterSpacing: '0.06em', fontWeight: 500, marginBottom: 20,
            textTransform: 'uppercase',
          }}>
            <IconSparkles /> AI-Powered Reporting
          </div>
          <h1 style={{
            fontFamily: 'DM Serif Display, serif', fontSize: 'clamp(32px, 5vw, 52px)',
            fontWeight: 400, lineHeight: 1.15, letterSpacing: '-0.5px',
            marginBottom: 16,
          }}>
            Transform sales data<br />
            <em style={{ color: 'var(--copper-light)' }}>into executive intelligence</em>
          </h1>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.6)', maxWidth: 480, margin: '0 auto', lineHeight: 1.7 }}>
            Upload a CSV or Excel file. Receive a polished AI-generated narrative
            brief in your inbox within seconds.
          </p>
        </div>
      </div>

      {/* Main */}
      <main style={{ flex: 1, padding: '48px 24px', maxWidth: 720, width: '100%', margin: '0 auto' }}>

        {status === 'success' ? (
          /* ── Success State ── */
          <div style={{ animation: 'fadeUp 0.5s ease both', textAlign: 'center' }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%', background: 'var(--success-bg)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 24px', position: 'relative',
            }}>
              <div style={{
                position: 'absolute', inset: 0, borderRadius: '50%',
                border: '2px solid var(--success)', opacity: 0.3,
                animation: 'pulse-ring 1.5s ease-out both',
              }} />
              <span style={{ color: 'var(--success)', transform: 'scale(1.4)' }}><IconCheck /></span>
            </div>
            <h2 style={{ fontFamily: 'DM Serif Display, serif', fontSize: 28, marginBottom: 12, fontWeight: 400 }}>
              Report Delivered!
            </h2>
            <p style={{ color: 'var(--slate)', marginBottom: 8, fontSize: 15 }}>
              Your AI-generated summary has been sent to
            </p>
            <p style={{
              fontWeight: 600, fontSize: 16, color: 'var(--copper)',
              marginBottom: 32, letterSpacing: '-0.2px',
            }}>
              {result?.recipient}
            </p>

            <div style={{
              background: '#fff', border: '1px solid var(--border)', borderRadius: 12,
              padding: '24px 28px', textAlign: 'left', marginBottom: 32,
              boxShadow: 'var(--shadow)',
            }}>
              <div style={{
                display: 'flex', gap: 32, paddingBottom: 16,
                borderBottom: '1px solid var(--cream)', marginBottom: 16,
              }}>
                {[
                  { label: 'File', value: result?.filename },
                  { label: 'Rows Processed', value: result?.rows_processed?.toLocaleString() },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mist)', marginBottom: 2 }}>{label}</div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{value}</div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--mist)', marginBottom: 8 }}>Summary Preview</div>
              <p style={{ fontSize: 14, color: 'var(--slate)', lineHeight: 1.7, fontStyle: 'italic' }}>
                "{result?.summary_preview}"
              </p>
            </div>

            <button
              onClick={reset}
              style={{
                background: 'var(--ink)', color: '#fff', border: 'none',
                borderRadius: 10, padding: '14px 36px', fontSize: 15,
                fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Analyse Another File
            </button>
          </div>
        ) : (
          /* ── Upload Form ── */
          <div>
            {/* Steps indicator */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 0,
              marginBottom: 40, padding: '0 8px',
            }}>
              {[
                { n: 1, label: 'Upload File' },
                { n: 2, label: 'Add Email' },
                { n: 3, label: 'Generate' },
              ].map(({ n, label }, i) => (
                <div key={n} style={{ display: 'flex', alignItems: 'center', flex: i < 2 ? 1 : 'none' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <StepBadge n={n} active={step === n} done={step > n} />
                    <span style={{
                      fontSize: 13, fontWeight: step === n ? 600 : 400,
                      color: step === n ? 'var(--ink)' : step > n ? 'var(--copper)' : 'var(--mist)',
                      whiteSpace: 'nowrap',
                    }}>{label}</span>
                  </div>
                  {i < 2 && <div style={{ flex: 1, height: 1, background: 'var(--border)', margin: '0 12px' }} />}
                </div>
              ))}
            </div>

            <div style={{
              background: '#fff', borderRadius: 16, boxShadow: 'var(--shadow)',
              border: '1px solid var(--border)', overflow: 'hidden',
            }}>

              {/* Drop Zone */}
              <div
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onClick={() => !file && fileInputRef.current?.click()}
                style={{
                  padding: '40px 32px',
                  border: `2px dashed ${dragOver ? 'var(--copper)' : file ? 'var(--success)' : 'var(--border)'}`,
                  borderRadius: '14px 14px 0 0',
                  background: dragOver ? 'var(--copper-muted)' : file ? 'var(--success-bg)' : 'var(--cream)',
                  cursor: file ? 'default' : 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s ease',
                  margin: 0,
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  style={{ display: 'none' }}
                  onChange={e => handleFile(e.target.files[0])}
                />

                {file ? (
                  <div style={{ animation: 'fadeUp 0.4s ease both' }}>
                    <div style={{
                      display: 'inline-flex', alignItems: 'center', gap: 10,
                      background: '#fff', borderRadius: 10, padding: '12px 20px',
                      border: '1px solid var(--border)', marginBottom: 12,
                      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                    }}>
                      <span style={{ color: 'var(--success)' }}><IconFile /></span>
                      <div style={{ textAlign: 'left' }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{file.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--mist)' }}>{formatSize(file.size)}</div>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); setFile(null) }}
                        style={{
                          background: 'var(--cream)', border: 'none', borderRadius: '50%',
                          width: 24, height: 24, cursor: 'pointer', display: 'flex',
                          alignItems: 'center', justifyContent: 'center', color: 'var(--slate)',
                          marginLeft: 8, flexShrink: 0,
                        }}
                      >
                        <IconX />
                      </button>
                    </div>
                    <p style={{ fontSize: 13, color: 'var(--success)', fontWeight: 500 }}>
                      ✓ File ready to analyse
                    </p>
                  </div>
                ) : (
                  <div>
                    <div style={{
                      width: 56, height: 56, borderRadius: 14,
                      background: dragOver ? 'var(--copper)' : 'var(--ink)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      margin: '0 auto 16px', color: '#fff',
                      transition: 'background 0.2s',
                    }}>
                      <IconUpload />
                    </div>
                    <p style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>
                      {dragOver ? 'Drop to upload' : 'Drop your file here'}
                    </p>
                    <p style={{ fontSize: 13, color: 'var(--mist)' }}>
                      or <span style={{ color: 'var(--copper)', fontWeight: 500 }}>click to browse</span>
                      {' '}· CSV, XLSX, XLS · max 10 MB
                    </p>
                  </div>
                )}
              </div>

              {/* Email + Submit */}
              <div style={{ padding: '28px 32px' }}>
                <label style={{
                  display: 'block', fontSize: 12, fontWeight: 600,
                  textTransform: 'uppercase', letterSpacing: '0.08em',
                  color: 'var(--slate)', marginBottom: 8,
                }}>
                  Recipient Email
                </label>
                <div style={{ position: 'relative', marginBottom: 24 }}>
                  <span style={{
                    position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)',
                    color: 'var(--mist)', pointerEvents: 'none',
                  }}>
                    <IconMail />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && file && email && handleSubmit()}
                    placeholder="executive@company.com"
                    style={{
                      width: '100%', padding: '13px 16px 13px 44px',
                      border: `1.5px solid ${email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'var(--error)' : 'var(--border)'}`,
                      borderRadius: 10, fontSize: 15, fontFamily: 'inherit',
                      background: '#fff', outline: 'none', color: 'var(--ink)',
                      transition: 'border-color 0.2s',
                    }}
                    onFocus={e => e.target.style.borderColor = 'var(--copper)'}
                    onBlur={e => e.target.style.borderColor = 'var(--border)'}
                  />
                </div>

                {/* Error banner */}
                {(error || status === 'error') && (
                  <div style={{
                    background: 'var(--error-bg)', border: '1px solid rgba(139,26,26,0.2)',
                    borderRadius: 8, padding: '10px 14px', marginBottom: 20,
                    fontSize: 13, color: 'var(--error)', animation: 'fadeUp 0.3s ease both',
                  }}>
                    ⚠ {error}
                  </div>
                )}

                <button
                  onClick={handleSubmit}
                  disabled={!file || !email || status === 'loading'}
                  style={{
                    width: '100%', padding: '15px 24px',
                    background: (!file || !email) ? 'var(--cream)' : 'var(--ink)',
                    color: (!file || !email) ? 'var(--mist)' : '#fff',
                    border: 'none', borderRadius: 10, fontSize: 15,
                    fontWeight: 600, cursor: (!file || !email) ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', gap: 10,
                    transition: 'all 0.2s ease',
                    transform: status === 'loading' ? 'none' : 'scale(1)',
                  }}
                  onMouseEnter={e => { if (file && email && status !== 'loading') e.target.style.background = '#1a1a2e' }}
                  onMouseLeave={e => { if (file && email && status !== 'loading') e.target.style.background = 'var(--ink)' }}
                >
                  {status === 'loading' ? (
                    <><Spinner /> Generating insight…</>
                  ) : (
                    <><IconSparkles /> Generate & Send Report</>
                  )}
                </button>

                <p style={{ fontSize: 12, color: 'var(--mist)', textAlign: 'center', marginTop: 12 }}>
                  Rate limited to 10 requests/min · Data is not stored
                </p>
              </div>
            </div>

            {/* Feature cards */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16, marginTop: 32,
            }}>
              {[
                { icon: '🔒', title: 'Secured', desc: 'Rate limiting, input validation & security headers' },
                { icon: '⚡', title: 'Instant', desc: 'AI analysis delivered in seconds via Gemini or Groq' },
                { icon: '📬', title: 'Emailed', desc: 'Polished HTML brief sent directly to your inbox' },
              ].map(({ icon, title, desc }) => (
                <div key={title} style={{
                  background: '#fff', border: '1px solid var(--border)', borderRadius: 12,
                  padding: '20px 20px', animation: 'fadeUp 0.5s ease both',
                }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{title}</div>
                  <div style={{ fontSize: 13, color: 'var(--mist)', lineHeight: 1.5 }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        borderTop: '1px solid var(--border)', padding: '20px 40px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        fontSize: 12, color: 'var(--mist)',
      }}>
        <span>© 2026 Rabbitt AI · Sales Insight Automator</span>
        <span>Built with FastAPI + React + Gemini</span>
      </footer>
    </div>
  )
}
