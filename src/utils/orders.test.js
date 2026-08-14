import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildOrderPayload, buildWhatsAppUrl, createOrderNumber } from './orders.js'

describe('orders', () => {
  it('genera un identificador legible', () => {
    assert.match(createOrderNumber(new Date('2026-08-13T12:00:00Z')), /^ROT-20260813-[A-Z0-9]{5}$/)
  })

  it('prepara un payload y una URL de WhatsApp completos', () => {
    const order = buildOrderPayload({
      customer: { name: ' Ana ', phone: ' 111 ' },
      cart: [{ id: '1', code: '001', name: 'Producto', price: 500, quantity: 2 }],
      total: 1000,
      orderNumber: 'ROT-1',
    })
    assert.deepEqual(order.customer, { name: 'Ana', phone: '111' })
    assert.equal(order.items[0].subtotal, 1000)
    assert.match(decodeURIComponent(buildWhatsAppUrl('5411', order)), /ROT-1/)
  })
})
