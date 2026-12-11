import CameraDialog from './CameraDialog.jsx'
import { usesMobileCapture } from './camera.js'
import { useEffect, useId, useRef, useState } from 'react'
import { compressPhoto } from './photos.js'

export default function PhotoPicker({ value, onChange, onBusy, disabled = false, subject = 'produto', actionLabel = 'Preencher com IA', optional = true }) {
  const input = useRef(null)
  const requestId = useRef(0)
  const helpId = useId()
  const [cameraOpen, setCameraOpen] = useState(false)
  const [mobile] = useState(() => usesMobileCapture())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => { requestId.current += 1 }, [])
  async function processPhoto(file) {
    if (!file) return
    const request = ++requestId.current
    setBusy(true); onBusy(true); setError('')
    try {
      const photo = await compressPhoto(file)
      if (request === requestId.current) onChange(photo)
    } catch (error) {
      if (request === requestId.current) setError(error.message)
    } finally {
      if (request === requestId.current) { setBusy(false); onBusy(false) }
    }
  }
  function choose(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    processPhoto(file)
  }
  return <fieldset className="photo-picker" disabled={disabled || busy}>
    <legend>Foto {optional && <span className="optional-label">(opcional)</span>}</legend>
    {value && <img className="photo-preview" src={value} alt={`Prévia da foto: ${subject}`} />}
    <input ref={input} type="file" accept="image/*" capture={mobile ? 'environment' : undefined} onChange={choose} hidden aria-label={`Selecionar foto: ${subject}`} />
    <div className="photo-actions">
      <button className="secondary-button" type="button" onClick={() => mobile ? input.current?.click() : setCameraOpen(true)} aria-describedby={helpId}>{value ? 'Trocar foto' : 'Tirar foto'}</button>
      {value && <button className="secondary-button" type="button" onClick={() => { onChange(null); setError('') }}>Remover foto</button>}
    </div>
    <p className="field-help" id={helpId}>No celular, use a câmera; no computador, use a webcam ou escolha uma imagem. A foto será reduzida e salva neste aparelho. O envio à IA só acontece se você clicar em “{actionLabel}”.</p>
    {cameraOpen && <CameraDialog onClose={() => setCameraOpen(false)}
      onCapture={file => { setCameraOpen(false); processPhoto(file) }}
      onChooseFile={() => { setCameraOpen(false); input.current?.click() }} />}
    {busy && <p role="status">Preparando foto…</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </fieldset>
}
