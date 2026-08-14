import { CheckCircle2, Plus, X } from 'lucide-react'
import { formatMoney } from '../utils/currency'
import { ModalShell } from './ModalShell'
import { ProductImage } from './ProductImage'
import { QuantityControl } from './QuantityControl'

export function ProductModal({ product, quantity, onClose, onAdd, onIncrement, onDecrement }) {
  return (
    <ModalShell
      open={Boolean(product)}
      onClose={onClose}
      titleId="product-title"
      panelClass="product-modal"
    >
      {product && (
        <>
          <button type="button" className="modal-x" onClick={onClose} aria-label="Cerrar detalle">
            <X aria-hidden="true" />
          </button>
          <div className="modal-image">
            <ProductImage key={product.id} product={product} priority />
          </div>
          <div className="modal-info">
            <em>PRODUCTO</em>
            <small>Código: {product.code}</small>
            <h2 id="product-title">{product.name}</h2>
            <div className="modal-price">{formatMoney(product.price)}</div>
            {quantity ? (
              <>
                <div className="modal-qty">
                  <span>Cantidad</span>
                  <QuantityControl
                    quantity={quantity}
                    onDecrement={() => onDecrement(product.id)}
                    onIncrement={() => onIncrement(product)}
                  />
                </div>
                <div className="added">
                  <CheckCircle2 size={17} aria-hidden="true" />
                  {quantity} unidad{quantity === 1 ? '' : 'es'} en tu carrito
                </div>
              </>
            ) : (
              <button type="button" className="primary full" onClick={() => onAdd(product)}>
                <Plus aria-hidden="true" /> Agregar al carrito
              </button>
            )}
          </div>
        </>
      )}
    </ModalShell>
  )
}
