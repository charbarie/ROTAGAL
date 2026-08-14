import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { products } from './catalog.js'

describe('catálogo', () => {
  it('no tiene IDs repetidos ni precios inválidos', () => {
    assert.equal(new Set(products.map((product) => product.id)).size, products.length)
    assert.equal(
      products.every((product) => Number.isFinite(product.price) && product.price >= 0),
      true,
    )
  })

  it('mantiene controladas las imágenes faltantes', () => {
    const imageDirectory = path.resolve('public/products')
    const missing = products.filter(
      (product) =>
        product.image && !fs.existsSync(path.join(imageDirectory, `${product.image}.jpg`)),
    )
    assert.deepEqual(missing, [])
  })
})
