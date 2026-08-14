import { formatMoney } from './currency.js'

export const ORDER_API_URL = import.meta.env?.VITE_ORDER_API_URL?.trim() || ''

export function createOrderNumber(date = new Date()) {
  const day = date.toISOString().slice(0, 10).replaceAll('-', '')
  const suffix = Math.random().toString(36).slice(2, 7).toUpperCase()
  return `ROT-${day}-${suffix}`
}

export function buildOrderPayload({ customer, cart, total, orderNumber }) {
  return {
    orderNumber,
    createdAt: new Date().toISOString(),
    customer: {
      name: customer.name.trim(),
      phone: customer.phone.trim(),
    },
    items: cart.map((item) => ({
      id: item.id,
      code: item.code,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      subtotal: item.price * item.quantity,
    })),
    total,
    currency: 'ARS',
  }
}

export function formatOrderMessage(order) {
  const lines = order.items
    .map(
      (item) => `• ${item.quantity} x ${item.name} (${item.code}) — ${formatMoney(item.subtotal)}`,
    )
    .join('\n')

  return [
    `Nuevo pedido ROTAGAL ${order.orderNumber}`,
    '',
    `Nombre: ${order.customer.name}`,
    `Teléfono: ${order.customer.phone}`,
    '',
    'Productos:',
    lines,
    '',
    `Total estimado: ${formatMoney(order.total)}`,
  ].join('\n')
}

export function buildWhatsAppUrl(phone, order) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(formatOrderMessage(order))}`
}

export async function submitOrder(order, signal) {
  if (!ORDER_API_URL) {
    return { mode: 'whatsapp' }
  }

  const response = await fetch(ORDER_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
    signal,
  })

  if (!response.ok) {
    throw new Error(`No se pudo enviar el pedido (${response.status})`)
  }

  const data = await response.json().catch(() => ({}))
  return { mode: 'api', data }
}
