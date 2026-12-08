import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Home,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { ALL_CATEGORIES } from './catalog'
import { CartDrawer } from './components/CartDrawer'
import { CheckoutModal } from './components/CheckoutModal'
import { FiltersSheet } from './components/FiltersSheet'
import { ProductCard } from './components/ProductCard'
import { ProductModal } from './components/ProductModal'
import { useCart } from './hooks/useCart'
import { useCatalog } from './hooks/useCatalog'
import { logUsageEvent } from './utils/analytics'
import { filterAndSortProducts } from './utils/catalogFilters'
import { formatMoney } from './utils/currency'

const EMAIL = 'char.barie@gmail.com'
const WHATSAPP = '541157121330'
const PAGE_SIZE = 24

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Nombre A-Z' },
  { value: 'name-desc', label: 'Nombre Z-A' },
  { value: 'price-desc', label: 'Precio mayor' },
  { value: 'price-asc', label: 'Precio menor' },
]

export function App() {
  const { products, categories, loading } = useCatalog()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState(ALL_CATEGORIES)
  const [sort, setSort] = useState('name-asc')
  const [page, setPage] = useState(0)
  const [cartOpen, setCartOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [customer, setCustomer] = useState({ name: '', phone: '' })
  const [toast, setToast] = useState('')
  const [showTop, setShowTop] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const desktopSearchRef = useRef(null)
  const mobileSearchRef = useRef(null)
  const { cart, count, total, add, increment, decrement, remove, clear, quantityFor } =
    useCart(products)

  function focusSearch() {
    const input = window.matchMedia('(max-width: 700px)').matches
      ? mobileSearchRef.current
      : desktopSearchRef.current
    input?.focus()
    input?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  useEffect(() => {
    void logUsageEvent('catalog_view')
  }, [])

  useEffect(() => {
    function handleKeyDown(event) {
      const tagName = document.activeElement?.tagName
      const isTyping =
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName) ||
        document.activeElement?.isContentEditable
      if (event.key === '/' && !isTyping) {
        event.preventDefault()
        focusSearch()
      }
    }

    function handleScroll() {
      setShowTop(window.scrollY > 500)
    }

    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  useEffect(() => {
    if (!toast) return undefined
    const timeout = setTimeout(() => setToast(''), 1800)
    return () => clearTimeout(timeout)
  }, [toast])

  const filteredProducts = useMemo(() => {
    return filterAndSortProducts({
      products,
      search,
      category,
      allCategories: ALL_CATEGORIES,
      sort,
    })
  }, [products, search, category, sort])

  useEffect(() => {
    const query = search.trim()
    if (loading || query.length < 2) return undefined
    const timeout = setTimeout(() => {
      void logUsageEvent('search', {
        query: query.slice(0, 80),
        resultCount: filteredProducts.length,
      })
    }, 900)
    return () => clearTimeout(timeout)
  }, [filteredProducts.length, loading, search])

  const categoriesWithCount = useMemo(
    () =>
      categories.map((item) => ({
        ...item,
        count: products.filter((product) => product.categoryId === item.id).length,
      })),
    [categories, products],
  )

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))
  const shownProducts = filteredProducts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const selectedCategory = categories.find((item) => item.id === category)?.name
  const activeFilterCount = Number(category !== ALL_CATEGORIES)

  function addProduct(product) {
    add(product)
    void logUsageEvent('add_to_cart', {
      productId: product.id,
      productName: product.name.slice(0, 120),
      cartCount: count + 1,
    })
    setToast(`${product.name} agregado`)
  }

  function openProduct(product) {
    setSelected(product)
    void logUsageEvent('product_view', {
      productId: product.id,
      productName: product.name.slice(0, 120),
    })
  }

  function updateSearch(value) {
    setSearch(value)
    setPage(0)
  }

  function updateCategory(value) {
    setCategory(value)
    setPage(0)
  }

  function updateSort(value) {
    setSort(value)
    setPage(0)
  }

  function goToPage(nextPage) {
    setPage(Math.max(0, Math.min(pageCount - 1, nextPage)))
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
  }

  function resetFilters() {
    setSearch('')
    setCategory(ALL_CATEGORIES)
    setSort('name-asc')
    setPage(0)
  }

  function openCartWhatsApp() {
    const message = [
      'Hola ROTAGAL, quiero consultar por este pedido:',
      '',
      ...cart.map((item) => `• ${item.quantity} x ${item.name}`),
      '',
      `Total estimado: ${formatMoney(total)}`,
    ].join('\n')
    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer',
    )
    void logUsageEvent('whatsapp_opened', {
      channel: 'quick_cart',
      cartCount: count,
      total,
    })
  }

  const pageNumbers = Array.from({ length: pageCount }, (_, index) => index).filter(
    (index) =>
      pageCount <= 7 || index === 0 || index === pageCount - 1 || Math.abs(index - page) <= 1,
  )

  return (
    <div className="app">
      <a className="skip-link" href="#catalogo">
        Saltar al catálogo
      </a>
      <header className="header">
        <div className="head-inner">
          <a className="brand" href="#catalogo" aria-label="ROTAGAL, ir al catálogo">
            <img
              className="brand-logo"
              src={`${import.meta.env.BASE_URL}brand-logo.png`}
              alt="ROTAGAL"
            />
          </a>
          <div className="search desktop">
            <Search aria-hidden="true" />
            <input
              ref={desktopSearchRef}
              type="search"
              value={search}
              onChange={(event) => updateSearch(event.target.value)}
              placeholder="Buscar por producto o código..."
              aria-label="Buscar productos"
            />
            {search ? (
              <button
                type="button"
                className="search-clear"
                onClick={() => updateSearch('')}
                aria-label="Limpiar búsqueda"
              >
                <X size={16} aria-hidden="true" />
              </button>
            ) : (
              <kbd aria-hidden="true">/</kbd>
            )}
          </div>
          <div className="head-actions">
            <button type="button" className="cart-button" onClick={() => setCartOpen(true)}>
              <ShoppingCart aria-hidden="true" />
              <span className="cart-label">
                <span>Carrito</span>
                {count > 0 && <small>{formatMoney(total)}</small>}
              </span>
              {count > 0 && <b aria-label={`${count} productos`}>{count}</b>}
            </button>
            <button
              type="button"
              className="menu"
              onClick={() => setMobileMenuOpen((current) => !current)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            >
              {mobileMenuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className="search mobile">
          <Search aria-hidden="true" />
          <input
            ref={mobileSearchRef}
            type="search"
            value={search}
            onChange={(event) => updateSearch(event.target.value)}
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
          />
          {search && (
            <button type="button" onClick={() => updateSearch('')} aria-label="Limpiar búsqueda">
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        {mobileMenuOpen && (
          <nav id="mobile-menu" className="mobile mobile-menu" aria-label="Menú principal">
            <a href="#catalogo" onClick={() => setMobileMenuOpen(false)}>
              Catálogo
            </a>
            <a href="#contacto" onClick={() => setMobileMenuOpen(false)}>
              Contacto
            </a>
            <a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </nav>
        )}
      </header>

      <main id="catalogo">
        <section className="toolbar" aria-labelledby="catalog-title">
          <div>
            <em>CATÁLOGO</em>
            <h1 id="catalog-title">Encontrá lo que buscás</h1>
            <p className="catalog-copy">Elegí tus productos y confirmá el pedido por WhatsApp.</p>
            {loading && (
              <p className="catalog-sync" role="status">
                Actualizando catálogo…
              </p>
            )}
            <p className="results-count" aria-live="polite">
              {filteredProducts.length} producto{filteredProducts.length === 1 ? '' : 's'}
              {selectedCategory ? ` · ${selectedCategory}` : ''}
              {search ? ` · “${search}”` : ''}
            </p>
          </div>
          <div className="desktop controls">
            <label>
              Categoría
              <select value={category} onChange={(event) => updateCategory(event.target.value)}>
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
              <select value={sort} onChange={(event) => updateSort(event.target.value)}>
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mobile mobile-controls">
            <button type="button" onClick={() => setFiltersOpen(true)}>
              <SlidersHorizontal size={16} aria-hidden="true" /> Filtrar y ordenar
              {activeFilterCount > 0 && <b>{activeFilterCount}</b>}
            </button>
          </div>
        </section>

        <ol className="catalog-flow" aria-label="Cómo realizar un pedido">
          <li>
            <Search size={17} aria-hidden="true" />
            <span>
              <b>1. Buscá</b> por nombre o código
            </span>
          </li>
          <li>
            <ShoppingCart size={17} aria-hidden="true" />
            <span>
              <b>2. Armá</b> tu carrito
            </span>
          </li>
          <li>
            <MessageCircle size={17} aria-hidden="true" />
            <span>
              <b>3. Confirmá</b> por WhatsApp
            </span>
          </li>
        </ol>

        <nav className="category-tabs" aria-label="Filtrar por categoría">
          <button
            type="button"
            className={category === ALL_CATEGORIES ? 'active' : ''}
            onClick={() => updateCategory(ALL_CATEGORIES)}
            aria-pressed={category === ALL_CATEGORIES}
          >
            Todos <span>{products.length}</span>
          </button>
          {categoriesWithCount.map((item) => (
            <button
              type="button"
              key={item.id}
              className={category === item.id ? 'active' : ''}
              onClick={() => updateCategory(item.id)}
              aria-pressed={category === item.id}
            >
              {item.name} <span>{item.count}</span>
            </button>
          ))}
        </nav>

        {(search || category !== ALL_CATEGORIES) && (
          <div className="chips">
            <span>Filtros activos</span>
            {search && (
              <button type="button" onClick={() => updateSearch('')}>
                “{search}” <X size={13} aria-hidden="true" />
              </button>
            )}
            {selectedCategory && (
              <button type="button" onClick={() => updateCategory(ALL_CATEGORIES)}>
                {selectedCategory} <X size={13} aria-hidden="true" />
              </button>
            )}
            <button type="button" className="clear" onClick={resetFilters}>
              Limpiar todo
            </button>
          </div>
        )}

        {shownProducts.length ? (
          <div className="grid">
            {shownProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={quantityFor(product.id)}
                onAdd={addProduct}
                onIncrement={increment}
                onDecrement={decrement}
                onOpen={openProduct}
              />
            ))}
          </div>
        ) : (
          <section className="empty results">
            <div className="empty-icon">
              <Search aria-hidden="true" />
            </div>
            <h2>No encontramos ese producto</h2>
            <p>Probá con otro nombre, código o categoría.</p>
            <button type="button" className="primary" onClick={resetFilters}>
              <RotateCcw size={16} aria-hidden="true" /> Ver todos
            </button>
          </section>
        )}

        {shownProducts.length > 0 && pageCount > 1 && (
          <nav className="pagination" aria-label="Páginas del catálogo">
            <button
              type="button"
              disabled={!page}
              onClick={() => goToPage(page - 1)}
              aria-label="Página anterior"
            >
              <ChevronLeft aria-hidden="true" />
              <span>Anterior</span>
            </button>
            <div>
              {pageNumbers.map((pageNumber, position) => (
                <Fragment key={pageNumber}>
                  {position > 0 && pageNumber - pageNumbers[position - 1] > 1 && (
                    <span aria-hidden="true">…</span>
                  )}
                  <button
                    type="button"
                    className={pageNumber === page ? 'active' : ''}
                    onClick={() => goToPage(pageNumber)}
                    aria-label={`Página ${pageNumber + 1}`}
                    aria-current={pageNumber === page ? 'page' : undefined}
                  >
                    {pageNumber + 1}
                  </button>
                </Fragment>
              ))}
            </div>
            <button
              type="button"
              disabled={page >= pageCount - 1}
              onClick={() => goToPage(page + 1)}
              aria-label="Página siguiente"
            >
              <span>Siguiente</span>
              <ChevronRight aria-hidden="true" />
            </button>
            <span className="page-status">
              Página {page + 1} de {pageCount}
            </span>
          </nav>
        )}
      </main>

      <footer id="contacto">
        <div className="foot-inner">
          <div className="footer-brand">
            <img
              className="footer-logo"
              src={`${import.meta.env.BASE_URL}brand-logo.png`}
              alt="ROTAGAL"
            />
            <p>Catálogo online y pedidos directos.</p>
          </div>
          <div className="footer-contact">
            <a href={`tel:+${WHATSAPP}`}>
              <Phone size={15} aria-hidden="true" /> 11 5712-1330
            </a>
            <a href={`mailto:${EMAIL}`}>
              <Mail size={15} aria-hidden="true" /> {EMAIL}
            </a>
            <a
              className="footer-cta"
              href={`https://wa.me/${WHATSAPP}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" /> Consultar por WhatsApp
            </a>
          </div>
        </div>
        <small>© {new Date().getFullYear()} ROTAGAL</small>
      </footer>

      {count > 0 && (
        <div className="mobile mobile-cart">
          <div>
            <ShoppingCart size={18} aria-hidden="true" />
            <span>{count} productos</span>
            <b>{formatMoney(total)}</b>
          </div>
          <button type="button" onClick={() => setCartOpen(true)}>
            Ver carrito
          </button>
        </div>
      )}

      <nav className="mobile bottom-nav" aria-label="Navegación móvil">
        <a href="#catalogo">
          <Home aria-hidden="true" />
          <span>Inicio</span>
        </a>
        <button type="button" onClick={focusSearch}>
          <Search aria-hidden="true" />
          <span>Buscar</span>
        </button>
        <button type="button" onClick={() => setCartOpen(true)} className="bottom-cart">
          <ShoppingCart aria-hidden="true" />
          {count > 0 && <b>{count}</b>}
          <span>Carrito</span>
        </button>
        <button type="button" onClick={() => setFiltersOpen(true)}>
          <SlidersHorizontal aria-hidden="true" />
          <span>Filtros</span>
        </button>
      </nav>

      <a
        className="wa"
        href={`https://wa.me/${WHATSAPP}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Contactar a ROTAGAL por WhatsApp"
      >
        <MessageCircle aria-hidden="true" />
        <span>WhatsApp</span>
      </a>
      {showTop && (
        <button
          type="button"
          className="top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Volver arriba"
        >
          <ArrowUp size={17} aria-hidden="true" />
        </button>
      )}

      <CartDrawer
        open={cartOpen}
        cart={cart}
        total={total}
        count={count}
        onClose={() => setCartOpen(false)}
        onIncrement={increment}
        onDecrement={decrement}
        onRemove={remove}
        onClear={clear}
        onCheckout={() => {
          setCartOpen(false)
          setCheckoutOpen(true)
          void logUsageEvent('checkout_started', { cartCount: count, total })
        }}
        onWhatsApp={openCartWhatsApp}
      />
      <ProductModal
        product={selected}
        quantity={selected ? quantityFor(selected.id) : 0}
        onClose={() => setSelected(null)}
        onAdd={addProduct}
        onIncrement={increment}
        onDecrement={decrement}
      />
      <FiltersSheet
        open={filtersOpen}
        category={category}
        categories={categories}
        sort={sort}
        onCategory={updateCategory}
        onSort={updateSort}
        resultCount={filteredProducts.length}
        activeFilterCount={activeFilterCount}
        onReset={resetFilters}
        onClose={() => setFiltersOpen(false)}
      />
      {checkoutOpen && (
        <CheckoutModal
          open
          cart={cart}
          total={total}
          customer={customer}
          onCustomer={setCustomer}
          onClose={() => setCheckoutOpen(false)}
          onOrderConfirmed={clear}
          whatsappNumber={WHATSAPP}
        />
      )}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} aria-hidden="true" />
          {toast}
        </div>
      )}
    </div>
  )
}
