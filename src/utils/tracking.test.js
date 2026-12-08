import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { summarizeTracking } from './tracking.js'

describe('seguimiento', () => {
  it('resume el embudo sin mezclar estados comerciales', () => {
    const summary = summarizeTracking({
      events: [
        { type: 'catalog_view', sessionId: 'a' },
        { type: 'catalog_view', sessionId: 'b' },
        { type: 'product_view', sessionId: 'a', productId: '366', productName: 'Producto' },
        { type: 'product_view', sessionId: 'b', productId: '366', productName: 'Producto' },
        { type: 'add_to_cart', sessionId: 'a' },
        { type: 'search', sessionId: 'a', query: 'inexistente', resultCount: 0 },
      ],
      orders: [{ total: 1200 }, { total: 800 }],
    })

    assert.equal(summary.visits, 2)
    assert.equal(summary.uniqueSessions, 2)
    assert.equal(summary.orders, 2)
    assert.equal(summary.estimatedRevenue, 2000)
    assert.deepEqual(summary.topProducts[0], { id: '366', name: 'Producto', count: 2 })
    assert.deepEqual(summary.zeroSearches[0], { query: 'inexistente', count: 1 })
  })
})
