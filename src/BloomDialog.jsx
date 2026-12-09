import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

export default function BloomDialog({ children, titleId, onClose, locked = false }) {
  const dialog = useRef(null)
  const startedOutside = useRef(false)
  useEffect(() => {
    const element = dialog.current
    const previous = document.activeElement
    element.showModal()
    return () => { element.close(); if (previous?.isConnected) previous.focus() }
  }, [])
  function outside(event) {
    if (event.target !== event.currentTarget) return false
    const rect = event.currentTarget.getBoundingClientRect()
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
  }
  return createPortal(<dialog ref={dialog} className="photo-dialog bloom-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); if (!locked) onClose() }}
    onPointerDown={event => { startedOutside.current = outside(event) }}
    onClick={event => { event.stopPropagation(); if (!locked && startedOutside.current && outside(event)) onClose(); startedOutside.current = false }}>
    {children}
  </dialog>, document.body)
}
