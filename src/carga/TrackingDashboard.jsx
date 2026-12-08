import { useCallback, useEffect, useMemo, useState } from 'react'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import { BarChart3, RefreshCw, SearchX, ShoppingBag, Users } from 'lucide-react'
import { formatMoney } from '../utils/currency'
import { summarizeTracking } from '../utils/tracking'
import { db } from './firebase'

function timestampValue(value) {
  if (value?.toDate) return value.toDate()
  const parsed = value ? new Date(value) : null
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : null
}

function formatDate(value) {
  const date = timestampValue(value)
  return date
    ? new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
    : 'Sin fecha'
}

function docsData(snapshot) {
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
}

export function TrackingDashboard({ user }) {
  const [data, setData] = useState({ events: [], orders: [], uploads: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [events, orders, uploads] = await Promise.all([
        getDocs(query(collection(db, 'eventos'), orderBy('createdAt', 'desc'), limit(1000))),
        getDocs(query(collection(db, 'pedidos'), orderBy('createdAt', 'desc'), limit(300))),
        getDocs(query(collection(db, 'cargas'), where('userId', '==', user.uid), limit(200))),
      ])
      setData({
        events: docsData(events),
        orders: docsData(orders),
        uploads: docsData(uploads).sort(
          (a, b) =>
            (timestampValue(b.createdAt)?.getTime() || 0) -
            (timestampValue(a.createdAt)?.getTime() || 0),
        ),
      })
    } catch (cause) {
      console.error(cause)
      setError(
        'No pudimos cargar el seguimiento. Revisá las reglas de Firebase e intentá nuevamente.',
      )
    } finally {
      setLoading(false)
    }
  }, [user.uid])

  useEffect(() => {
    const timeout = setTimeout(() => void load(), 0)
    return () => clearTimeout(timeout)
  }, [load])

  const summary = useMemo(
    () => summarizeTracking({ events: data.events, orders: data.orders }),
    [data],
  )

  return (
    <main className="carga-main tracking-main">
      <div className="tracking-title">
        <div>
          <span className="carga-eyebrow">Seguimiento</span>
          <h1>Actividad del catálogo</h1>
          <p>Pedidos registrados, uso del sitio y publicaciones realizadas.</p>
        </div>
        <button type="button" onClick={load} disabled={loading}>
          <RefreshCw size={17} className={loading ? 'spin' : ''} />
          {loading ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      {error && <div className="tracking-error">{error}</div>}

      <section className="tracking-kpis" aria-label="Resumen de actividad">
        <article>
          <Users />
          <span>Sesiones</span>
          <b>{summary.uniqueSessions}</b>
          <small>{summary.visits} visitas</small>
        </article>
        <article>
          <BarChart3 />
          <span>Productos vistos</span>
          <b>{summary.productViews}</b>
          <small>{summary.cartAdds} agregados al carrito</small>
        </article>
        <article>
          <ShoppingBag />
          <span>Pedidos</span>
          <b>{summary.orders}</b>
          <small>{formatMoney(summary.estimatedRevenue)} estimados</small>
        </article>
        <article>
          <SearchX />
          <span>Sin resultados</span>
          <b>{summary.zeroSearches.reduce((sum, item) => sum + item.count, 0)}</b>
          <small>{summary.whatsappOpens} aperturas de WhatsApp</small>
        </article>
      </section>

      <div className="tracking-grid">
        <section className="tracking-panel">
          <h2>Productos más consultados</h2>
          {summary.topProducts.length ? (
            <ol className="tracking-ranking">
              {summary.topProducts.map((product) => (
                <li key={product.id}>
                  <span>
                    <b>{product.name}</b>
                    <small>Código {product.id}</small>
                  </span>
                  <strong>{product.count}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="tracking-empty">
              Los datos comenzarán a aparecer con las próximas visitas.
            </p>
          )}
        </section>
        <section className="tracking-panel">
          <h2>Búsquedas sin resultado</h2>
          {summary.zeroSearches.length ? (
            <ol className="tracking-ranking">
              {summary.zeroSearches.map((item) => (
                <li key={item.query}>
                  <span>
                    <b>“{item.query}”</b>
                  </span>
                  <strong>{item.count}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="tracking-empty">Todavía no hay búsquedas sin resultado.</p>
          )}
        </section>
      </div>

      <section className="tracking-panel tracking-wide">
        <h2>Pedidos registrados</h2>
        {data.orders.length ? (
          <div className="tracking-table-wrap">
            <table className="tracking-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Productos</th>
                  <th>Total</th>
                  <th>Canal</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => (
                  <tr key={order.id}>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>
                      <b>{order.orderNumber}</b>
                    </td>
                    <td>
                      {order.customer?.name}
                      <small>{order.customer?.phone}</small>
                    </td>
                    <td>
                      {order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 0}
                    </td>
                    <td>
                      <b>{formatMoney(order.total || 0)}</b>
                    </td>
                    <td>{order.channel === 'api' ? 'Web' : 'WhatsApp'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="tracking-empty">Los pedidos confirmados desde ahora aparecerán acá.</p>
        )}
      </section>

      <section className="tracking-panel tracking-wide">
        <h2>Historial de publicaciones</h2>
        {data.uploads.length ? (
          <div className="tracking-uploads">
            {data.uploads.map((upload) => (
              <article key={upload.id}>
                <div>
                  <b>{upload.csv?.name || 'Publicación de catálogo'}</b>
                  <small>
                    {formatDate(upload.createdAt)} · {upload.userEmail}
                  </small>
                </div>
                <span>{upload.mode === 'replace' ? 'Reemplazo completo' : 'Actualización'}</span>
                <dl>
                  <div>
                    <dt>Filas</dt>
                    <dd>{upload.rowCount || 0}</dd>
                  </div>
                  <div>
                    <dt>Nuevos</dt>
                    <dd>{upload.createdCount ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Actualizados</dt>
                    <dd>{upload.updatedCount ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Inactivos</dt>
                    <dd>{upload.deactivatedCount ?? '—'}</dd>
                  </div>
                  <div>
                    <dt>Fotos</dt>
                    <dd>{upload.matchedPhotoCount ?? upload.photoCount ?? 0}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        ) : (
          <p className="tracking-empty">Todavía no hay publicaciones para mostrar.</p>
        )}
      </section>
    </main>
  )
}
