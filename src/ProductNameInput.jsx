import { useRef, useState } from 'react'
import { suggestProducts } from './catalog.js'
import ProductIcon from './ProductIcon.jsx'

export default function ProductNameInput({ onSelect }) {
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const input = useRef(null)
  const suggestions = suggestProducts(value)
  const visible = open && suggestions.length > 0
  function select(item) {
    setValue(item.name)
    setOpen(false)
    setActive(-1)
    onSelect(item)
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
      document.getElementById(`product-option-${next}`)?.scrollIntoView({ block: 'nearest' })
    }
    if (event.key === 'Enter' && visible && active >= 0) {
      event.preventDefault()
      select(suggestions[active])
    }
  }
  return <div className="name-autocomplete" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setActive(-1) } }}>
    <input id="product-name" name="name" required maxLength={120} autoFocus ref={input}
      value={value} onChange={event => { setValue(event.target.value); setOpen(true); setActive(-1) }}
      onFocus={() => setOpen(true)} onKeyDown={navigate} placeholder="Ex.: Hidratante facial" autoComplete="off"
      role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? 'product-suggestions' : undefined}
      aria-activedescendant={visible && active >= 0 ? `product-option-${active}` : undefined} aria-describedby="product-name-help" />
    {visible && <ul id="product-suggestions" role="listbox" aria-label="Tipos de produto" className="product-suggestions">
      {suggestions.map((item, index) => <li id={`product-option-${index}`} role="option" key={item.name} aria-selected={active === index}
        onPointerDown={event => event.preventDefault()} onClick={() => select(item)}>
        <ProductIcon type={item.icon}/><span>{item.name}<small>{item.category}</small></span>
      </li>)}
    </ul>}
    <p id="product-name-help" className="field-help">Escolha uma sugestão ou escreva o nome do seu produto.</p>
    <span className="visually-hidden" role="status">{open && value.trim() ? `${suggestions.length} sugestões disponíveis. Você também pode usar um nome próprio.` : ''}</span>
  </div>
}
