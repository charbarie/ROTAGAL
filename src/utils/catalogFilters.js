export function normalizeSearch(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleUpperCase('es-AR')
}

export function filterAndSortProducts({ products, search, category, allCategories, sort }) {
  const query = normalizeSearch(search.trim())
  const filtered = products.filter((product) => {
    const matchesCategory = category === allCategories || product.categoryId === category
    const haystack = normalizeSearch(`${product.name} ${product.code} ${product.image || ''}`)
    return matchesCategory && (!query || haystack.includes(query))
  })

  return [...filtered].sort((left, right) => {
    if (sort === 'name-asc')
      return left.name.localeCompare(right.name, 'es', { sensitivity: 'base' })
    if (sort === 'name-desc')
      return right.name.localeCompare(left.name, 'es', { sensitivity: 'base' })
    if (sort === 'price-asc') return left.price - right.price
    return right.price - left.price
  })
}
