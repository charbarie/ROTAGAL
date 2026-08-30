import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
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
      [validRow, { ...validRow, Cantidad: '-1' }],
      REQUIRED_CSV_COLUMNS,
    )
    assert.match(invalid.errors.join(' '), /Clave duplicada/)
    assert.match(invalid.errors.join(' '), /Cantidad inválida/)
  })
})
