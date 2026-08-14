import { Minus, Plus } from 'lucide-react'

export function QuantityControl({ quantity, onDecrement, onIncrement, small = false }) {
  return (
    <div className={`qty ${small ? 'small' : ''}`} aria-label="Selector de cantidad">
      <button type="button" onClick={onDecrement} aria-label="Quitar una unidad">
        <Minus size={small ? 14 : 17} aria-hidden="true" />
      </button>
      <b aria-live="polite" aria-label={`${quantity} unidades`}>
        {quantity}
      </b>
      <button type="button" onClick={onIncrement} aria-label="Agregar una unidad">
        <Plus size={small ? 14 : 17} aria-hidden="true" />
      </button>
    </div>
  )
}
