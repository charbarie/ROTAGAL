import { useCallback, useEffect, useMemo, useState } from 'react'
import { productsById as localProductsById } from '../catalog'
import { normalizeStoredCart } from '../utils/cartStorage'

const STORAGE_KEY = 'rotagal-cart-v2'
const LEGACY_STORAGE_KEY = 'rotagal-cart'

function readCart() {
  try {
    const current = localStorage.getItem(STORAGE_KEY)
    if (current) return normalizeStoredCart(JSON.parse(current), localProductsById)

    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY)
    return legacy ? normalizeStoredCart(JSON.parse(legacy), localProductsById) : []
  } catch {
    return []
  }
}

export function useCart(products) {
  const [items, setItems] = useState(readCart)
  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    localStorage.removeItem(LEGACY_STORAGE_KEY)
  }, [items])

  const add = useCallback((product) => {
    setItems((current) => {
      const found = current.find((item) => item.id === product.id)
      return found
        ? current.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
          )
        : [...current, { id: product.id, quantity: 1 }]
    })
  }, [])

  const increment = useCallback((product) => add(product), [add])

  const decrement = useCallback((id) => {
    setItems((current) =>
      current
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity - 1 } : item))
        .filter((item) => item.quantity > 0),
    )
  }, [])

  const remove = useCallback((id) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const cart = useMemo(
    () =>
      items
        .map((item) => {
          const product = productsById.get(item.id)
          return product ? { ...product, quantity: item.quantity } : null
        })
        .filter(Boolean),
    [items, productsById],
  )

  const count = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart])
  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  )
  const quantityFor = useCallback(
    (id) => cart.find((item) => item.id === id)?.quantity || 0,
    [cart],
  )

  return { cart, count, total, add, increment, decrement, remove, clear, quantityFor }
}
