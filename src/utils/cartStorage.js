export function normalizeStoredCart(value, validProductIds) {
  if (!Array.isArray(value)) return []

  const quantities = new Map()

  for (const item of value) {
    const id = String(item?.id ?? item?.i ?? '')
    const quantity = Number(item?.quantity ?? item?.q)

    if (validProductIds.has(id) && Number.isInteger(quantity) && quantity > 0) {
      quantities.set(id, (quantities.get(id) || 0) + quantity)
    }
  }

  return [...quantities].map(([id, quantity]) => ({ id, quantity }))
}
