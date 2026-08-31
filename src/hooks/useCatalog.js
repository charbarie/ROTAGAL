import { useEffect, useMemo, useState } from 'react'
import { categories as localCategories, products as localProducts } from '../catalog'

export function useCatalog() {
  const [products, setProducts] = useState(localProducts)
  const [source, setSource] = useState('local')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [{ collection, getDocs, query, where }, { db, firebaseReady }] = await Promise.all([
          import('firebase/firestore'),
          import('../carga/firebase'),
        ])
        if (!firebaseReady || !db) return
        const snapshot = await getDocs(
          query(collection(db, 'productos'), where('active', '==', true)),
        )
        const remote = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
        if (active && remote.length) {
          setProducts(remote)
          setSource('firebase')
        }
      } catch (error) {
        console.warn('No se pudo cargar el catálogo de Firebase; se usa el local.', error)
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(() => {
    if (source === 'local') return localCategories
    const names = [...new Set(products.map((product) => product.category).filter(Boolean))].sort()
    return names.map((name) => ({ id: name, name }))
  }, [products, source])

  return { products, categories, source, loading }
}
