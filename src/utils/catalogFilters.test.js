import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { filterAndSortProducts } from './catalogFilters.js'

const products = [
  { id: '1', categoryId: 'a', name: 'Ábaco', code: '001', image: '001', price: 200 },
  { id: '2', categoryId: 'b', name: 'Botella', code: '002', image: '002', price: 100 },
]

describe('filterAndSortProducts', () => {
  it('busca sin distinguir tildes ni mayúsculas', () => {
    const result = filterAndSortProducts({
      products,
      search: 'abaco',
      category: 'all',
      allCategories: 'all',
      sort: 'name-asc',
    })
    assert.deepEqual(
      result.map((product) => product.id),
      ['1'],
    )
  })

  it('filtra categorías y ordena por precio', () => {
    const result = filterAndSortProducts({
      products,
      search: '',
      category: 'b',
      allCategories: 'all',
      sort: 'price-desc',
    })
    assert.deepEqual(
      result.map((product) => product.id),
      ['2'],
    )
  })
})
