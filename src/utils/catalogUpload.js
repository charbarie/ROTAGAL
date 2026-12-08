export const REQUIRED_CSV_COLUMNS = [
  'Clave',
  'Unidad',
  'Nombre del producto',
  'Cantidad',
  'Precio de Venta',
  'Categoría',
]

export function cleanCsvValue(value) {
  return String(value ?? '').trim()
}

export function fileProductCode(name) {
  return cleanCsvValue(name)
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
}

export function parseInventoryNumber(value) {
  const raw = cleanCsvValue(value).replace(/\s/g, '')
  if (!raw) return Number.NaN

  let normalized = raw
  if (raw.includes(',') && raw.includes('.')) {
    normalized =
      raw.lastIndexOf(',') > raw.lastIndexOf('.')
        ? raw.replace(/\./g, '').replace(',', '.')
        : raw.replace(/,/g, '')
  } else if (raw.includes(',')) {
    normalized = raw.replace(',', '.')
  } else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(raw)) {
    normalized = raw.replace(/\./g, '')
  }

  return /^-?\d+(?:\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN
}

export function validateInventoryCsv(rows, fields = []) {
  const normalizedFields = fields.map(cleanCsvValue)
  const missingColumns = REQUIRED_CSV_COLUMNS.filter((column) => !normalizedFields.includes(column))
  const errors = missingColumns.length
    ? [`Faltan columnas obligatorias: ${missingColumns.join(', ')}.`]
    : []
  const validRows = []
  const seenCodes = new Set()

  if (missingColumns.length) return { errors, validRows, missingColumns }

  rows.forEach((row, index) => {
    const line = index + 2
    const code = cleanCsvValue(row.Clave)
    const name = cleanCsvValue(row['Nombre del producto'])
    const stock = parseInventoryNumber(row.Cantidad)
    const price = parseInventoryNumber(row['Precio de Venta'])
    const rowErrors = []

    if (!code) rowErrors.push('Clave vacía')
    if (!name) rowErrors.push('Nombre del producto vacío')
    if (code && seenCodes.has(code)) rowErrors.push(`Clave duplicada (${code})`)
    if (!Number.isFinite(stock) || stock < 0) rowErrors.push('Cantidad inválida')
    if (!Number.isFinite(price) || price < 0) rowErrors.push('Precio de Venta inválido')

    if (rowErrors.length) {
      const location = code ? `Fila ${line} (ID ${code})` : `Fila ${line}`
      errors.push(`${location}: ${rowErrors.join(', ')}.`)
      return
    }

    seenCodes.add(code)
    validRows.push(row)
  })

  return { errors, validRows, missingColumns }
}

export function analyzeCatalogUpload({ rows, photoNames = [], existingProducts = [], mode }) {
  const incomingCodes = new Set(rows.map((row) => cleanCsvValue(row.Clave)))
  const existingByCode = new Map(
    existingProducts.map((product) => [cleanCsvValue(product.code || product.id), product]),
  )
  const photoCodes = photoNames.map(fileProductCode)
  const photoCounts = new Map()
  photoCodes.forEach((code) => photoCounts.set(code, (photoCounts.get(code) || 0) + 1))

  const matchedPhotoCodes = [...new Set(photoCodes.filter((code) => incomingCodes.has(code)))]
  const unmatchedPhotos = photoNames.filter((_, index) => !incomingCodes.has(photoCodes[index]))
  const duplicatePhotoCodes = [...photoCounts]
    .filter(([, count]) => count > 1)
    .map(([code]) => code)
  const created = [...incomingCodes].filter((code) => !existingByCode.has(code))
  const updated = [...incomingCodes].filter((code) => existingByCode.has(code))
  const deactivated =
    mode === 'replace'
      ? existingProducts.filter(
        (product) =>
          product.active !== false &&
          !incomingCodes.has(cleanCsvValue(product.code || product.id)),
      )
      : []
  const newWithoutPhoto = created.filter(
    (code) => !matchedPhotoCodes.includes(code) && !existingByCode.get(code)?.imageUrl,
  )

  return {
    created: created.length,
    updated: updated.length,
    deactivated: deactivated.length,
    matchedPhotos: matchedPhotoCodes.length,
    unmatchedPhotos,
    duplicatePhotoCodes,
    newWithoutPhoto: newWithoutPhoto.length,
  }
}
