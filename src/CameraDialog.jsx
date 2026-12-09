import { useEffect, useId, useRef, useState } from 'react'
import BloomDialog from './BloomDialog.jsx'
import { cameraError, stopCamera } from './camera.js'
import { photoSize } from './photos.js'

export default function CameraDialog({ onClose, onCapture, onChooseFile }) {
  const titleId = useId()
  const video = useRef(null)
  const stream = useRef(null)
  const mounted = useRef(false)
  const capturing = useRef(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let cancelled = false
    mounted.current = true
    async function open() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported')
        const media = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        if (cancelled) { stopCamera(media); return }
        stream.current = media
        video.current.srcObject = media
        await video.current.play()
      } catch (error) {
        if (!cancelled) { stopCamera(stream.current); stream.current = null; setError(cameraError(error)); setReady(false) }
      }
    }
    open()
    return () => { cancelled = true; mounted.current = false; stopCamera(stream.current); stream.current = null }
  }, [])
  function close() { stopCamera(stream.current); onClose() }
  async function capture() {
    if (capturing.current || !ready) return
    capturing.current = true; setBusy(true)
    try {
      const frame = video.current
      if (!frame?.videoWidth || !frame.videoHeight) throw new Error('Aguarde a imagem da câmera aparecer.')
      const canvas = document.createElement('canvas')
      const size = photoSize(frame.videoWidth, frame.videoHeight)
      canvas.width = size.width; canvas.height = size.height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Não foi possível capturar a foto. Escolha um arquivo.')
      context.drawImage(frame, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
      if (!mounted.current) return
      if (!blob) throw new Error('Não foi possível capturar a foto. Tente novamente.')
      stopCamera(stream.current)
      onCapture(new File([blob], 'bloom-camera.jpg', { type: 'image/jpeg' }))
    } catch (error) { if (mounted.current) setError(error.message) }
    finally { capturing.current = false; if (mounted.current) setBusy(false) }
  }
  return <BloomDialog titleId={titleId} onClose={close}>
    <h3 id={titleId}>Foto do produto</h3>
    <video className="camera-preview" ref={video} muted playsInline autoPlay aria-label="Imagem ao vivo da câmera"
      onCanPlay={() => { if (stream.current && !capturing.current) setReady(true) }} />
    {!ready && !error && <p role="status">Aguardando a câmera… Permita o acesso quando o navegador solicitar.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-actions">
      <button type="button" className="primary-button" onClick={capture} disabled={!ready || busy}>Capturar</button>
      <button type="button" className="secondary-button" onClick={() => { stopCamera(stream.current); onChooseFile() }} disabled={busy}>Escolher arquivo</button>
      <button type="button" className="secondary-button" onClick={close}>Cancelar</button>
    </div>
    <p className="storage-note">A câmera é desligada ao fechar. A foto fica só neste aparelho.</p>
  </BloomDialog>
}
