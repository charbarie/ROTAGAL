import { useState } from 'react'
import { Package } from 'lucide-react'

export function ProductImage({ product, priority = false }) {
  const [failed, setFailed] = useState(false)

  if (failed || !product.image) {
    return (
      <div className="placeholder" aria-label="Imagen no disponible">
        <Package size={32} aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      className="pimg"
      src={product.imageUrl || `${import.meta.env.BASE_URL}products/${product.image}.jpg`}
      alt={product.name}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
