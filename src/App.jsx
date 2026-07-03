import { useEffect, useMemo, useRef, useState } from 'react'
import {
  verifyUploaderCode,
  getActiveProjects,
  prepareSocialPost
} from './api'
import {
  getUploader,
  setUploader,
  clearAll,
  getDeviceId,
  getQueue,
  saveQueue,
  enqueueItem
} from './storage'
import { processPhotoFile } from './imageProcessing'
import { uploadPhotoItem, getRetryDelay } from './uploadQueue'

const STEPS = ['bind', 'project', 'capture', 'upload', 'done']

export default function App() {
  const [step, setStep] = useState(() => (getUploader() ? 'project' : 'bind'))
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [photos, setPhotos] = useState([])
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0, pct: 0 })
  const [contextNote, setContextNote] = useState('')
  const [prepareMsg, setPrepareMsg] = useState('')
  const uploader = useMemo(() => getUploader(), [step])
  const deviceId = useMemo(() => getDeviceId(), [])

  useEffect(() => {
    if (step === 'project' && uploader) {
      setLoading(true)
      getActiveProjects(uploader.id)
        .then(setProjects)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
    }
  }, [step, uploader])

  const bind = async () => {
    setError('')
    setLoading(true)
    try {
      const data = await verifyUploaderCode(code.trim(), deviceId)
      setUploader(data.uploader)
      setStep('project')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const onFiles = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setLoading(true)
    setError('')
    try {
      const processed = await Promise.all(files.map(processPhotoFile))
      const withIds = processed.map((p) => ({
        ...p,
        clientId: crypto.randomUUID(),
        projectId
      }))
      setPhotos(withIds)
      setStep('upload')
      runUploads(withIds)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  const runUploads = async (items) => {
    const u = getUploader()
    if (!u) return
    setUploadProgress({ current: 0, total: items.length, pct: 0 })
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      setUploadProgress({ current: i + 1, total: items.length, pct: 0 })
      let attempt = 0
      while (true) {
        try {
          await uploadPhotoItem(item, u.id, (pct) =>
            setUploadProgress({ current: i + 1, total: items.length, pct })
          )
          break
        } catch (e) {
          attempt++
          if (attempt >= 5) {
            enqueueItem({ ...item, error: e.message })
            setError(`Fotka ${i + 1}: ${e.message}`)
            break
          }
          await new Promise((r) => setTimeout(r, getRetryDelay(attempt - 1)))
        }
      }
    }
    setStep('done')
  }

  const prepareNow = async () => {
    setPrepareMsg('')
    setError('')
    setLoading(true)
    try {
      const res = await prepareSocialPost({
        projectId,
        uploaderId: uploader.id,
        contextNote: contextNote.trim()
      })
      if (res.waiting && res.message) setPrepareMsg(res.message)
      else if (res.noPhotos) setPrepareMsg('Žiadne nové fotky na prípravu príspevku.')
      else setPrepareMsg('Príspevok sa pripraví — text bude čoskoro v Manageri.')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const resetSession = () => {
    clearAll()
    setStep('bind')
    setPhotos([])
    setProjectId('')
    setContextNote('')
  }

  return (
    <div className="app">
      <header className="header">
        <strong>PCW Foto-upload</strong>
        {uploader && <span className="muted">{uploader.name}</span>}
      </header>

      {error && <div className="error">{error}</div>}

      {step === 'bind' && (
        <section className="card">
          <h1>Prístupový kód</h1>
          <p className="muted">Zadaj 6-miestny kód od majstra.</p>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="input code"
          />
          <button className="btn" disabled={loading || code.length !== 6} onClick={bind}>
            {loading ? 'Overujem…' : 'Pokračovať'}
          </button>
        </section>
      )}

      {step === 'project' && (
        <section className="card">
          <h1>Výber zákazky</h1>
          {loading && <p>Načítavam…</p>}
          <select className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">— vyber projekt —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} {p.city ? `(${p.city})` : ''}
              </option>
            ))}
          </select>
          <button className="btn" disabled={!projectId} onClick={() => setStep('capture')}>
            Ďalej — fotky
          </button>
          <button className="btn-link" onClick={resetSession}>Zmeniť kód</button>
        </section>
      )}

      {step === 'capture' && (
        <section className="card">
          <h1>Fotky</h1>
          <p className="muted">Odfot alebo vyber z galérie. Logo sa pridá automaticky.</p>
          <label className="btn file-label">
            Pridať fotky
            <input type="file" accept="image/*" capture="environment" multiple hidden onChange={onFiles} />
          </label>
          <button className="btn-link" onClick={() => setStep('project')}>Späť</button>
        </section>
      )}

      {step === 'upload' && (
        <section className="card">
          <h1>Nahrávam…</h1>
          <p>
            Fotka {uploadProgress.current} / {uploadProgress.total}
          </p>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.round(uploadProgress.pct * 100)}%` }} />
          </div>
        </section>
      )}

      {step === 'done' && (
        <section className="card">
          <h1>Hotovo</h1>
          <p className="muted">Príspevok sa pripraví sám do ~30 min.</p>
          <label className="field">
            <span>Krátka poznámka (voliteľné)</span>
            <textarea
              maxLength={200}
              rows={2}
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              placeholder="napr. kuchyňa dub, montáž Žilina"
            />
          </label>
          <p className="hint">Poznámka sa uloží len po kliknutí na „Pripraviť teraz".</p>
          <button className="btn" disabled={loading} onClick={prepareNow}>
            {loading ? 'Odosielam…' : 'Pripraviť teraz'}
          </button>
          {prepareMsg && <p className="ok">{prepareMsg}</p>}
          <button className="btn secondary" onClick={() => { setPhotos([]); setStep('capture') }}>
            Ďalšie fotky
          </button>
          <button className="btn-link" onClick={() => setStep('project')}>Iná zákazka</button>
        </section>
      )}
    </div>
  )
}
