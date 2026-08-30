import { useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { addDoc, collection, doc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import Papa from 'papaparse'
import { CheckCircle2, FileSpreadsheet, Image, LogOut, Trash2, UploadCloud } from 'lucide-react'
import { cleanCsvValue, parseInventoryNumber, validateInventoryCsv } from '../utils/catalogUpload'
import { auth, db, firebaseReady, storage } from './firebase'
import './carga.css'

const bytes = (value) => `${(value / 1024 / 1024).toFixed(value > 1048576 ? 1 : 2)} MB`
const clean = cleanCsvValue
const fileCode = (name) =>
  clean(name)
    .replace(/\.[^.]+$/, '')
    .toLowerCase()

function csvProduct(row, imageUrls, batchId) {
  const code = clean(row.Clave)
  const category = clean(row.Categoría) || 'VARIOS'
  return {
    id: code,
    code,
    name: clean(row['Nombre del producto']),
    category,
    categoryId: category,
    image: code,
    price: parseInventoryNumber(row['Precio de Venta']),
    unitQuantity: clean(row.Unidad) || 'PIEZA',
    stock: parseInventoryNumber(row.Cantidad),
    active: true,
    batchId,
    updatedAt: serverTimestamp(),
    ...(imageUrls.get(code.toLowerCase()) ? { imageUrl: imageUrls.get(code.toLowerCase()) } : {}),
  }
}

async function publishCatalog(rows, uploaded, batchId) {
  const validRows = rows.filter((row) => clean(row.Clave) && clean(row['Nombre del producto']))
  const imageUrls = new Map(uploaded.map((photo) => [fileCode(photo.name), photo.url]))
  const incomingIds = new Set(validRows.map((row) => clean(row.Clave)))
  const existing = await getDocs(collection(db, 'productos'))
  const writes = [
    ...existing.docs
      .filter((item) => !incomingIds.has(item.id))
      .map((item) => ({
        ref: item.ref,
        data: { active: false, updatedAt: serverTimestamp() },
        merge: true,
      })),
    ...validRows.map((row) => ({
      ref: doc(db, 'productos', clean(row.Clave)),
      data: csvProduct(row, imageUrls, batchId),
      merge: true,
    })),
  ]
  for (let start = 0; start < writes.length; start += 400) {
    const batch = writeBatch(db)
    writes
      .slice(start, start + 400)
      .forEach((write) => batch.set(write.ref, write.data, { merge: write.merge }))
    await batch.commit()
  }
}

function Logo() {
  return (
    <div className="carga-logo">
      <span>R</span>
      <div>
        <b>ROTAGAL</b>
        <small>Gestión de datos</small>
      </div>
    </div>
  )
}

function Login({ onDemo }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  async function submit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    if (!firebaseReady) {
      onDemo({ email: email || 'usuario@rotagal.com', uid: 'demo-user' })
      return
    }
    try {
      await signInWithEmailAndPassword(auth, email, password)
    } catch {
      setError('No pudimos iniciar sesión. Revisá el correo y la contraseña.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <main className="carga-login">
      <section className="carga-hero">
        <Logo />
        <div>
          <span>Portal de operaciones</span>
          <h1>Tus datos, listos para avanzar.</h1>
          <p>Centralizá archivos, imágenes y registros operativos en un único lugar seguro.</p>
        </div>
        <small>Acceso protegido y almacenamiento seguro</small>
      </section>
      <section className="carga-login-panel">
        <form className="carga-form" onSubmit={submit}>
          <span className="carga-eyebrow">Bienvenido</span>
          <h1>Iniciá sesión</h1>
          <p>Ingresá con tu cuenta para continuar al portal.</p>
          {!firebaseReady && (
            <div className="carga-alert">
              Modo demostración activo. Configurá Firebase para conectar el acceso real.
            </div>
          )}
          <label>
            <b>Correo electrónico</b>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nombre@empresa.com"
            />
          </label>
          <label>
            <b>Contraseña</b>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>
          {error && <p className="carga-error">{error}</p>}
          <button disabled={loading}>{loading ? 'Ingresando…' : 'Ingresar'}</button>
          <a href={import.meta.env.BASE_URL}>Volver al catálogo</a>
        </form>
      </section>
    </main>
  )
}

function Drop({ csv, onFiles }) {
  return (
    <label className="carga-drop">
      {csv ? <FileSpreadsheet /> : <Image />}
      <b>
        {csv ? 'Seleccioná o arrastrá el archivo CSV' : 'Seleccioná o arrastrá las fotografías'}
      </b>
      <small>{csv ? 'CSV hasta 10 MB' : 'JPG, PNG o WEBP hasta 15 MB'}</small>
      <input
        type="file"
        multiple={!csv}
        accept={csv ? '.csv,text/csv' : 'image/jpeg,image/png,image/webp'}
        onChange={(e) => onFiles([...e.target.files])}
      />
    </label>
  )
}

function Dashboard({ user, onLogout }) {
  const [csv, setCsv] = useState(null),
    [photos, setPhotos] = useState([]),
    [rows, setRows] = useState([])
  const [validationErrors, setValidationErrors] = useState([])
  const [error, setError] = useState(''),
    [status, setStatus] = useState('idle'),
    [progress, setProgress] = useState(0)
  const previews = useMemo(
    () => photos.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [photos],
  )
  useEffect(() => () => previews.forEach((item) => URL.revokeObjectURL(item.url)), [previews])
  function chooseCsv(files) {
    const file = files[0]
    if (!file?.name.toLowerCase().endsWith('.csv'))
      return setError('Seleccioná un archivo CSV válido.')
    if (file.size > 10485760) return setError('El CSV no puede superar los 10 MB.')
    Papa.parse(file, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: ({ data, errors, meta }) => {
        const structuralErrors = errors.map(
          (item) => `Fila ${(item.row ?? 0) + 2}: ${item.message}.`,
        )
        const validation = validateInventoryCsv(data, meta.fields)
        const nextErrors = [...structuralErrors, ...validation.errors]
        setCsv(file)
        setRows(validation.validRows)
        setValidationErrors(nextErrors)
        setError(
          nextErrors.length
            ? `${nextErrors.slice(0, 4).join(' ')}${nextErrors.length > 4 ? ` Hay ${nextErrors.length - 4} errores más.` : ''}`
            : '',
        )
      },
    })
  }
  function choosePhotos(files) {
    const valid = files.filter(
      (file) =>
        ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 15728640,
    )
    if (valid.length !== files.length)
      setError('Solo se admiten imágenes JPG, PNG o WEBP de hasta 15 MB.')
    setPhotos((current) =>
      [...current, ...valid].filter(
        (file, index, list) =>
          list.findIndex((other) => other.name === file.name && other.size === file.size) === index,
      ),
    )
  }
  async function upload() {
    if (!csv) return setError('Adjuntá el archivo CSV.')
    if (validationErrors.length) return setError('Corregí los errores del CSV antes de publicarlo.')
    setError('')
    setStatus('uploading')
    setProgress(5)
    try {
      if (!firebaseReady) {
        for (const value of [25, 50, 75, 100]) {
          await new Promise((resolve) => setTimeout(resolve, 150))
          setProgress(value)
        }
      } else {
        const batchId = `${Date.now()}-${user.uid}`,
          csvRef = ref(storage, `cargas/${user.uid}/${batchId}/${csv.name}`)
        await uploadBytes(csvRef, csv)
        setProgress(25)
        const uploaded = []
        for (let index = 0; index < photos.length; index++) {
          const photoRef = ref(storage, `cargas/${user.uid}/${batchId}/fotos/${photos[index].name}`)
          await uploadBytes(photoRef, photos[index])
          uploaded.push({
            name: photos[index].name,
            size: photos[index].size,
            url: await getDownloadURL(photoRef),
          })
          setProgress(25 + Math.round(((index + 1) / photos.length) * 65))
        }
        await publishCatalog(rows, uploaded, batchId)
        await addDoc(collection(db, 'cargas'), {
          userId: user.uid,
          userEmail: user.email,
          batchId,
          csv: { name: csv.name, size: csv.size, url: await getDownloadURL(csvRef) },
          photos: uploaded,
          photoCount: photos.length,
          rowCount: rows.length,
          status: 'pendiente',
          createdAt: serverTimestamp(),
        })
        setProgress(100)
      }
      setStatus('success')
    } catch (cause) {
      console.error(cause)
      setError('Ocurrió un error durante la carga. Intentá nuevamente.')
      setStatus('idle')
    }
  }
  function reset() {
    setCsv(null)
    setPhotos([])
    setRows([])
    setValidationErrors([])
    setError('')
    setStatus('idle')
    setProgress(0)
  }
  return (
    <div>
      <header className="carga-header">
        <Logo />
        <div>
          <span>{user.email}</span>
          <button onClick={onLogout} title="Cerrar sesión">
            <LogOut />
          </button>
        </div>
      </header>
      <main className="carga-main">
        <span className="carga-eyebrow">Nueva operación</span>
        <h1>Carga de catálogo</h1>
        <p>El CSV publica las cards; las fotografías son opcionales y se asocian por Clave.</p>
        {status === 'success' ? (
          <section className="carga-success">
            <CheckCircle2 size={52} />
            <h2>Catálogo publicado correctamente</h2>
            <p>
              Se procesaron {rows.length} productos y {photos.length} fotografías.
            </p>
            <button onClick={reset}>Realizar otra carga</button>
          </section>
        ) : (
          <div className="carga-layout">
            <section className="carga-stack">
              <article className="carga-card">
                <h2>
                  <span>1</span> Archivo de inventario
                </h2>
                <Drop csv onFiles={chooseCsv} />
                {csv && (
                  <div className="carga-file">
                    <span>
                      {csv.name} · {rows.length} productos ·{' '}
                      {validationErrors.length
                        ? `${validationErrors.length} errores`
                        : 'listo para publicar'}
                    </span>
                    <button
                      onClick={() => {
                        setCsv(null)
                        setRows([])
                        setValidationErrors([])
                        setError('')
                      }}
                    >
                      Quitar
                    </button>
                  </div>
                )}
              </article>
              <article className="carga-card">
                <h2>
                  <span>2</span> Fotografías (opcional)
                </h2>
                <Drop onFiles={choosePhotos} />
                {previews.length > 0 && (
                  <div className="carga-previews">
                    {previews.map(({ file, url }, index) => (
                      <div className="carga-preview" key={`${file.name}-${file.size}`}>
                        <img src={url} alt={file.name} />
                        <button
                          onClick={() => setPhotos((items) => items.filter((_, i) => i !== index))}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </section>
            <aside className="carga-summary">
              <h2>Resumen de publicación</h2>
              <p>
                <span>Productos válidos</span>
                <b>{rows.length}</b>
              </p>
              <p>
                <span>Fotografías</span>
                <b>{photos.length}</b>
              </p>
              <p>
                <span>Peso total</span>
                <b>{bytes((csv?.size || 0) + photos.reduce((sum, file) => sum + file.size, 0))}</b>
              </p>
              {error && <div className="carga-error">{error}</div>}
              {status === 'uploading' && (
                <div className="carga-progress">
                  <i style={{ width: `${progress}%` }} />
                </div>
              )}
              <button
                onClick={upload}
                disabled={status === 'uploading' || !csv || validationErrors.length > 0}
              >
                <UploadCloud size={19} />
                {status === 'uploading' ? ` Publicando ${progress}%` : ' Publicar catálogo'}
              </button>
            </aside>
          </div>
        )}
      </main>
    </div>
  )
}

export function CargaApp() {
  const [user, setUser] = useState(null),
    [checking, setChecking] = useState(firebaseReady)
  useEffect(() => {
    if (!auth) return
    return onAuthStateChanged(auth, (current) => {
      setUser(current)
      setChecking(false)
    })
  }, [])
  if (checking) return <div className="carga carga-loading">Conectando…</div>
  const logout = async () => {
    if (auth) await signOut(auth)
    else setUser(null)
  }
  return (
    <div className="carga">
      {user ? <Dashboard user={user} onLogout={logout} /> : <Login onDemo={setUser} />}
    </div>
  )
}
