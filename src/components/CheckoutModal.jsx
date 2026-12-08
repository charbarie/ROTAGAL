import { useState } from 'react'
import { CheckCircle2, ExternalLink, LoaderCircle, X } from 'lucide-react'
import { formatMoney } from '../utils/currency'
import {
  buildOrderPayload,
  buildWhatsAppUrl,
  createOrderNumber,
  ORDER_API_URL,
  submitOrder,
} from '../utils/orders'
import { ModalShell } from './ModalShell'
import { logUsageEvent, recordOrder } from '../utils/analytics'

export function CheckoutModal({
  open,
  cart,
  total,
  customer,
  onCustomer,
  onClose,
  onOrderConfirmed,
  whatsappNumber,
}) {
  const [phase, setPhase] = useState('form')
  const [error, setError] = useState('')
  const [order, setOrder] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setPhase('submitting')

    const nextOrder = buildOrderPayload({
      customer,
      cart,
      total,
      orderNumber: createOrderNumber(),
    })
    setOrder(nextOrder)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)

    try {
      const result = await submitOrder(nextOrder, controller.signal)

      if (result.mode === 'api') {
        await recordOrder(nextOrder, 'api')
        onOrderConfirmed()
        setPhase('success')
        return
      }

      const popup = window.open(buildWhatsAppUrl(whatsappNumber, nextOrder), '_blank')
      if (!popup) throw new Error('El navegador bloqueó la ventana de WhatsApp.')
      popup.opener = null
      void logUsageEvent('whatsapp_opened', {
        orderNumber: nextOrder.orderNumber,
        channel: 'whatsapp',
        cartCount: nextOrder.items.reduce((sum, item) => sum + item.quantity, 0),
        total: nextOrder.total,
      })
      setPhase('whatsapp')
    } catch (submitError) {
      setError(
        submitError.name === 'AbortError'
          ? 'El envío tardó demasiado. Probá nuevamente.'
          : submitError.message || 'No pudimos preparar el pedido.',
      )
      setPhase('error')
    } finally {
      clearTimeout(timeout)
    }
  }

  async function confirmWhatsApp() {
    setError('')
    setPhase('submitting')
    try {
      await recordOrder(order, 'whatsapp')
      onOrderConfirmed()
      setPhase('success')
    } catch {
      setError(
        'El mensaje pudo enviarse, pero no logramos registrar el pedido. Intentá nuevamente.',
      )
      setPhase('whatsapp')
    }
  }

  const isSubmitting = phase === 'submitting'

  return (
    <ModalShell open={open} onClose={onClose} titleId="checkout-title" panelClass="checkout">
      <div className="modal-head">
        <div>
          <em>ÚLTIMO PASO</em>
          <h2 id="checkout-title">Finalizar pedido</h2>
          <p>Dejanos tus datos y preparamos el pedido.</p>
        </div>
        <button type="button" className="icon" onClick={onClose} aria-label="Cerrar checkout">
          <X aria-hidden="true" />
        </button>
      </div>

      {phase === 'success' ? (
        <div className="success" role="status">
          <div>
            <CheckCircle2 size={42} aria-hidden="true" />
          </div>
          <h3>¡Pedido enviado!</h3>
          <p>
            Guardamos el pedido <b>{order?.orderNumber}</b>. El carrito se vació después de tu
            confirmación.
          </p>
          <button type="button" className="primary" onClick={onClose}>
            Volver al catálogo
          </button>
        </div>
      ) : phase === 'whatsapp' ? (
        <div className="success whatsapp-confirm">
          <div>
            <ExternalLink size={38} aria-hidden="true" />
          </div>
          <h3>Pedido preparado</h3>
          <p>
            Abrimos WhatsApp con el pedido <b>{order?.orderNumber}</b>. El carrito todavía está
            guardado.
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="button" className="primary full" onClick={confirmWhatsApp}>
            Ya envié el mensaje
          </button>
          <button
            type="button"
            className="secondary full"
            onClick={() => {
              const popup = window.open(buildWhatsAppUrl(whatsappNumber, order), '_blank')
              if (popup) popup.opener = null
            }}
          >
            Volver a abrir WhatsApp
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="fields">
            <label>
              Nombre *
              <input
                required
                value={customer.name}
                onChange={(event) => onCustomer({ ...customer, name: event.target.value })}
                autoComplete="name"
                placeholder="Tu nombre"
                enterKeyHint="next"
                disabled={isSubmitting}
              />
            </label>
            <label>
              Teléfono *
              <input
                required
                type="tel"
                inputMode="tel"
                minLength={6}
                value={customer.phone}
                onChange={(event) => onCustomer({ ...customer, phone: event.target.value })}
                autoComplete="tel"
                placeholder="11 1234-5678"
                enterKeyHint="done"
                disabled={isSubmitting}
              />
            </label>
          </div>

          <div className="summary">
            <div className="sum-head">
              <b>Resumen</b>
              <span>
                {cart.length} producto{cart.length === 1 ? '' : 's'}
              </span>
            </div>
            {cart.map((item) => (
              <div className="sum-line" key={item.id}>
                <span>
                  {item.quantity} × {item.name}
                </span>
                <b>{formatMoney(item.price * item.quantity)}</b>
              </div>
            ))}
            <div className="sum-total">
              <span>Total</span>
              <b>{formatMoney(total)}</b>
            </div>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="primary full" disabled={isSubmitting}>
            {isSubmitting && <LoaderCircle className="spinner" size={17} aria-hidden="true" />}
            {isSubmitting
              ? 'Procesando…'
              : ORDER_API_URL
                ? 'Enviar pedido'
                : 'Continuar por WhatsApp'}
          </button>
          <p className="note">
            {ORDER_API_URL
              ? 'El carrito se vaciará únicamente cuando el pedido sea recibido.'
              : 'El carrito se conservará hasta que confirmes que enviaste el mensaje.'}
          </p>
        </form>
      )}
    </ModalShell>
  )
}
