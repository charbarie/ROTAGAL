import { categories as legacyCategories, products as legacyProducts } from './data.js'

export const ALL_CATEGORIES = 'all'

export const categories = legacyCategories
  .filter((category) => category.i !== 0)
  .map((category) => ({
    id: String(category.i),
    name: category.n,
  }))

export const products = legacyProducts.map((product) => ({
  id: String(product.i),
  categoryId: product.c === 0 ? null : String(product.c),
  name: product.d,
  code: product.k,
  image: product.l && product.l !== 'null' ? String(product.l) : null,
  price: Number(product.v),
  unitQuantity: product.u,
  stock: product.z,
}))

export const productsById = new Map(products.map((product) => [product.id, product]))

if (import.meta.env?.DEV) {
  const ids = new Set()

  for (const product of products) {
    if (ids.has(product.id)) {
      console.warn(`Producto duplicado: ${product.id}`)
    }
    ids.add(product.id)
  }
}
