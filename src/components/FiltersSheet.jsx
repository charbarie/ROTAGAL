import { X } from 'lucide-react'
import { ALL_CATEGORIES } from '../catalog'
import { ModalShell } from './ModalShell'

export function FiltersSheet({
  open,
  category,
  categories,
  sort,
  resultCount,
  activeFilterCount,
  onCategory,
  onSort,
  onReset,
  onClose,
}) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      titleId="filters-title"
      overlayClass="bottom"
      panelClass="sheet"
    >
      <div className="handle" aria-hidden="true" />
      <div className="sheet-head">
        <div>
          <em>CATÁLOGO</em>
          <h2 id="filters-title">Filtros</h2>
          <p>{resultCount} resultados disponibles</p>
        </div>
        <button type="button" className="icon" onClick={onClose} aria-label="Cerrar filtros">
          <X aria-hidden="true" />
        </button>
      </div>
      <label>
        Categoría
        <select value={category} onChange={(event) => onCategory(event.target.value)}>
          <option value={ALL_CATEGORIES}>Todos</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Ordenar
        <select value={sort} onChange={(event) => onSort(event.target.value)}>
          <option value="name-asc">Nombre A-Z</option>
          <option value="name-desc">Nombre Z-A</option>
          <option value="price-desc">Precio mayor</option>
          <option value="price-asc">Precio menor</option>
        </select>
      </label>
      <div className="sheet-actions">
        {activeFilterCount > 0 && (
          <button type="button" className="secondary full" onClick={onReset}>
            Limpiar filtros
          </button>
        )}
        <button type="button" className="primary full" onClick={onClose}>
          Ver {resultCount} resultado{resultCount === 1 ? '' : 's'}
        </button>
      </div>
    </ModalShell>
  )
}
