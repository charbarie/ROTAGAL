import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  analyzeCatalogUpload,
  fileProductCode,
  parseInventoryNumber,
  REQUIRED_CSV_COLUMNS,
  validateInventoryCsv,
} from './catalogUpload.js'

const validRow = {
  Clave: '001',
  Unidad: 'PIEZA',
  'Nombre del producto': 'Producto',
  Cantidad: '3',
  'Precio de Venta': '3000',
  Categoría: 'VARIOS',
}

describe('carga de inventario', () => {
  it('interpreta números enteros y decimales del CSV', () => {
    assert.equal(parseInventoryNumber('3.000'), 3000)
    assert.equal(parseInventoryNumber('3,5'), 3.5)
    assert.equal(parseInventoryNumber('1.234,50'), 1234.5)
    assert.equal(parseInventoryNumber('1,234.50'), 1234.5)
    assert.equal(Number.isNaN(parseInventoryNumber('sin precio')), true)
  })

  it('acepta el formato esperado del inventario', () => {
    const result = validateInventoryCsv([validRow], REQUIRED_CSV_COLUMNS)
    assert.deepEqual(result.errors, [])
    assert.equal(result.validRows.length, 1)
  })

  it('informa columnas faltantes y filas inválidas', () => {
    const missing = validateInventoryCsv([validRow], ['Clave'])
    assert.match(missing.errors[0], /Faltan columnas obligatorias/)

    const invalid = validateInventoryCsv(
      [validRow, { ...validRow, Clave: '002', Cantidad: '-1' }],
      REQUIRED_CSV_COLUMNS,
    )
    assert.match(invalid.errors.join(' '), /Cantidad inválida/)
    assert.match(invalid.errors.join(' '), /Fila 3 \(ID 002\)/)
  })

  it('asocia fotografías por el código exacto del archivo', () => {
    assert.equal(fileProductCode(' 366.JPG '), '366')
    const result = analyzeCatalogUpload({
      rows: [validRow, { ...validRow, Clave: '366' }],
      photoNames: ['366.jpg', 'sin-producto.png'],
      existingProducts: [{ id: '001', code: '001', active: true }],
      mode: 'update',
    })
    assert.deepEqual(result, {
      created: 1,
      updated: 1,
      deactivated: 0,
      matchedPhotos: 1,
      unmatchedPhotos: ['sin-producto.png'],
      duplicatePhotoCodes: [],
      newWithoutPhoto: 0,
    })
  })

  it('sólo desactiva ausentes al reemplazar el catálogo completo', () => {
    const existingProducts = [
      { id: '001', code: '001', active: true },
      { id: '002', code: '002', active: true },
    ]
    const update = analyzeCatalogUpload({ rows: [validRow], existingProducts, mode: 'update' })
    const replace = analyzeCatalogUpload({ rows: [validRow], existingProducts, mode: 'replace' })
    assert.equal(update.deactivated, 0)
    assert.equal(replace.deactivated, 1)
  })
})
