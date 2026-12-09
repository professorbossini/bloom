import { useRef, useState } from 'react'
import { suggestBrands } from './brands.js'

export default function BrandInput() {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef(null)
  const suggestions = suggestBrands(value)
  const visible = open && suggestions.length > 0
  function select(item) {
    setValue(item)
    setOpen(false)
    setActive(-1)
    input.current?.focus()
  }
  function navigate(event) {
    if (event.key === 'Escape') { setOpen(false); setActive(-1); return }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!suggestions.length) return
      event.preventDefault()
      setOpen(true)
      const next = event.key === 'ArrowDown' ? (active + 1) % suggestions.length : (active <= 0 ? suggestions.length - 1 : active - 1)
      setActive(next)
      document.getElementById(`brand-option-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
    if (event.key === 'Enter' && visible && active >= 0) {
      event.preventDefault()
      select(suggestions[active])
    }
  }
  return <div className="name-autocomplete" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1) } }}>
    <input id="product-brand" name="brand" required maxLength={80} ref={input}
      value={value} onChange={event => { setValue(event.target.value); setOpen(true); setActive(-1) }}
      onFocus={() => setOpen(true)} onKeyDown={navigate} placeholder="Ex.: Natura" autoComplete="off"
      role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? 'brand-suggestions' : undefined}
      aria-activedescendant={visible && active >= 0 ? `brand-option-${active}` : undefined} aria-describedby="product-brand-help" />
    {visible && <ul id="brand-suggestions" role="listbox" aria-label="Marcas de beleza" className="product-suggestions brand-suggestions">
      {suggestions.map((item, index) => <li id={`brand-option-${index}`} role="option" key={item} aria-selected={active === index}
        onPointerDown={event => event.preventDefault()} onClick={() => select(item)}>
        <span>{item}</span>
      </li>)}
    </ul>}
    <p id="product-brand-help" className="field-help">Escolha uma sugestão ou escreva outra marca.</p>
    <span className="visually-hidden" role="status">{open && value.trim() ? `${suggestions.length} sugestões disponíveis. Você também pode escrever outra marca.` : ''}</span>
  </div>
}
