export const TRACKING_EVENT_TYPES = [
  'catalog_view',
  'search',
  'product_view',
  'add_to_cart',
  'checkout_started',
  'whatsapp_opened',
  'order_recorded',
]

export function summarizeTracking({ events = [], orders = [] }) {
  const count = (type) => events.filter((event) => event.type === type).length
  const sessions = new Set(events.map((event) => event.sessionId).filter(Boolean))
  const productViews = new Map()
  const zeroSearches = new Map()

  events.forEach((event) => {
    if (event.type === 'product_view' && event.productId) {
      const current = productViews.get(event.productId) || {
        id: event.productId,
        name: event.productName || event.productId,
        count: 0,
      }
      current.count += 1
      productViews.set(event.productId, current)
    }
    if (event.type === 'search' && event.resultCount === 0 && event.query) {
      zeroSearches.set(event.query, (zeroSearches.get(event.query) || 0) + 1)
    }
  })

  return {
    visits: count('catalog_view'),
    uniqueSessions: sessions.size,
    productViews: count('product_view'),
    cartAdds: count('add_to_cart'),
    checkouts: count('checkout_started'),
    whatsappOpens: count('whatsapp_opened'),
    orders: orders.length,
    estimatedRevenue: orders.reduce((sum, order) => sum + Number(order.total || 0), 0),
    topProducts: [...productViews.values()].sort((a, b) => b.count - a.count).slice(0, 8),
    zeroSearches: [...zeroSearches]
      .map(([query, countValue]) => ({ query, count: countValue }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
  }
}
