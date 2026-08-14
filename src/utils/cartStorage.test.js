import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { normalizeStoredCart } from './cartStorage.js'

const validIds = new Set(['1', '2'])

describe('normalizeStoredCart', () => {
  it('migra el formato anterior y combina cantidades repetidas', () => {
    assert.deepEqual(
      normalizeStoredCart(
        [
          { i: 1, q: 2 },
          { id: '1', quantity: 3 },
        ],
        validIds,
      ),
      [{ id: '1', quantity: 5 }],
    )
  })

  it('descarta valores corruptos, productos inexistentes y cantidades inválidas', () => {
    assert.deepEqual(
      normalizeStoredCart(
        [
          { id: '2', quantity: 1 },
          { id: '3', quantity: 2 },
          { id: '1', quantity: -1 },
        ],
        validIds,
      ),
      [{ id: '2', quantity: 1 }],
    )
    assert.deepEqual(normalizeStoredCart({ id: '1' }, validIds), [])
  })
})
