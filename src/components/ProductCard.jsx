import { Plus } from 'lucide-react'
import { formatMoney } from '../utils/currency'
import { ProductImage } from './ProductImage'
import { QuantityControl } from './QuantityControl'

export function ProductCard({ product, quantity, onAdd, onIncrement, onDecrement, onOpen }) {
  return (
    <article className="card">
      <button
        type="button"
        className="image-btn"
        onClick={() => onOpen(product)}
        aria-label={`Ver detalles de ${product.name}`}
      >
        <div className="image-box">
          <ProductImage product={product} />
        </div>
      </button>
      <div className="card-body">
        <small>Código: {product.code}</small>
        <button type="button" className="title" onClick={() => onOpen(product)}>
          {product.name}
        </button>
        <div className="card-bottom">
          <strong>{formatMoney(product.price)}</strong>
          {quantity ? (
            <QuantityControl
              quantity={quantity}
              onDecrement={() => onDecrement(product.id)}
              onIncrement={() => onIncrement(product)}
            />
          ) : (
            <button
              type="button"
              className="add"
              onClick={() => onAdd(product)}
              aria-label={`Agregar ${product.name} al carrito`}
            >
              <Plus size={18} aria-hidden="true" />
              <span>Agregar</span>
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
