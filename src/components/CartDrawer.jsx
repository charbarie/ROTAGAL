import { MessageCircle, ShoppingCart, Trash2, X } from 'lucide-react'
import { formatMoney } from '../utils/currency'
import { ModalShell } from './ModalShell'
import { ProductImage } from './ProductImage'
import { QuantityControl } from './QuantityControl'

export function CartDrawer({
  open,
  cart,
  total,
  count,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onClear,
  onCheckout,
  onWhatsApp,
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="cart-title"
      overlayClass="right"
      panelClass="drawer"
      panelAs="aside"
    >
      <header className="drawer-head">
        <div>
          <em>TU PEDIDO</em>
          <h2 id="cart-title">Carrito</h2>
          <p>
            {count} producto{count === 1 ? '' : 's'}
          </p>
        </div>
        <button type="button" className="icon" onClick={onClose} aria-label="Cerrar carrito">
          <X aria-hidden="true" />
        </button>
      </header>

      <div className="drawer-body">
        {!cart.length ? (
          <div className="empty">
            <div className="empty-icon">
              <ShoppingCart aria-hidden="true" />
            </div>
            <h3>Tu carrito está vacío</h3>
            <p>Agregá productos y los vas a encontrar acá.</p>
            <button type="button" className="primary" onClick={onClose}>
              Ver productos
            </button>
          </div>
        ) : (
          <>
            <div className="cart-list">
              {cart.map((item) => (
                <div className="cart-item" key={item.id}>
                  <div className="cart-img">
                    <ProductImage product={item} />
                  </div>
                  <div className="cart-info">
                    <div className="cart-top">
                      <div>
                        <h3>{item.name}</h3>
                        <span>{formatMoney(item.price)}</span>
                      </div>
                      <button
                        type="button"
                        className="trash"
                        onClick={() => onRemove(item.id)}
                        aria-label={`Eliminar ${item.name} del carrito`}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="cart-bottom">
                      <QuantityControl
                        quantity={item.quantity}
                        small
                        onDecrement={() => onDecrement(item.id)}
                        onIncrement={() => onIncrement(item)}
                      />
                      <b>{formatMoney(item.price * item.quantity)}</b>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="clear" onClick={onClear}>
              Vaciar carrito
            </button>
          </>
        )}
      </div>

      {cart.length > 0 && (
        <footer className="drawer-foot">
          <div className="total">
            <span>Subtotal</span>
            <b>{formatMoney(total)}</b>
          </div>
          <p>El precio final y la disponibilidad se confirman al procesar el pedido.</p>
          <button type="button" className="primary full" onClick={onCheckout}>
            Finalizar pedido
          </button>
          <button type="button" className="wa-outline" onClick={onWhatsApp}>
            <MessageCircle size={18} aria-hidden="true" /> Consultar por WhatsApp
          </button>
        </footer>
      )}
    </ModalShell>
  )
}
