import { TRACKING_EVENT_TYPES } from './tracking'

const SESSION_KEY = 'rotagal-session-v1'

function getSessionId() {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing) return existing
    const created = crypto.randomUUID()
    sessionStorage.setItem(SESSION_KEY, created)
    return created
  } catch {
    return `session-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
}

async function firestoreContext() {
  const [{ addDoc, collection, doc, serverTimestamp, setDoc }, { db, firebaseReady }] =
    await Promise.all([import('firebase/firestore'), import('../carga/firebase')])
  if (!firebaseReady || !db) return null
  return { addDoc, collection, doc, serverTimestamp, setDoc, db }
}

export async function logUsageEvent(type, details = {}) {
  if (!TRACKING_EVENT_TYPES.includes(type)) return
  try {
    const context = await firestoreContext()
    if (!context) return
    const { addDoc, collection, serverTimestamp, db } = context
    await addDoc(collection(db, 'eventos'), {
      type,
      sessionId: getSessionId(),
      createdAt: serverTimestamp(),
      ...details,
    })
  } catch (error) {
    console.warn('No se pudo registrar el evento de uso.', error)
  }
}

export async function recordOrder(order, channel) {
  const context = await firestoreContext()
  if (!context) throw new Error('Firebase no está disponible para registrar el pedido.')
  const { doc, serverTimestamp, setDoc, db } = context
  await setDoc(doc(db, 'pedidos', order.orderNumber), {
    orderNumber: order.orderNumber,
    clientCreatedAt: order.createdAt,
    createdAt: serverTimestamp(),
    customer: order.customer,
    items: order.items,
    total: order.total,
    currency: order.currency,
    channel,
  })
  await logUsageEvent('order_recorded', {
    orderNumber: order.orderNumber,
    channel,
    cartCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    total: order.total,
  })
}
