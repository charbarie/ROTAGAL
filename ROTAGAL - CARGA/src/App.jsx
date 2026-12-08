import { useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import Papa from 'papaparse'
import {
  CheckCircle2, ChevronRight, FileSpreadsheet, Image, LoaderCircle,
  LockKeyhole, LogOut, Mail, ShieldCheck, Trash2, UploadCloud, X, AlertCircle,
} from 'lucide-react'
import { auth, db, firebaseReady, storage } from './firebase'

const formatBytes = (bytes) => {
  if (!bytes) return '0 KB'
  return `${(bytes / 1024 / 1024).toFixed(bytes > 1024 * 1024 ? 1 : 2)} MB`
}

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500 text-lg font-black text-navy-950 shadow-sm">R</div>
      <div><p className="text-lg font-black tracking-[.12em] text-white">ROTAGAL</p><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Gestión de datos</p></div>
    </div>
  )
}

function Login({ onDemo }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault(); setError(''); setLoading(true)
    if (!firebaseReady) { onDemo({ email: email || 'usuario@rotagal.com' }); setLoading(false); return }
    try { await signInWithEmailAndPassword(auth, email, password) }
    catch { setError('No pudimos iniciar sesión. Revisá el correo y la contraseña.') }
    finally { setLoading(false) }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-navy-950 p-14 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_25%,#f2a900_0,transparent_28%),radial-gradient(circle_at_85%_75%,#29527a_0,transparent_35%)]" />
        <div className="relative"><Logo /></div>
        <div className="relative max-w-xl">
          <p className="mb-5 text-xs font-bold uppercase tracking-[.25em] text-brand-500">Portal de operaciones</p>
          <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-white">Tus datos, listos para avanzar.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">Centralizá archivos, imágenes y registros operativos en un único lugar seguro.</p>
        </div>
        <div className="relative flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={16} className="text-brand-500" /> Acceso protegido y almacenamiento seguro</div>
      </section>
      <section className="flex min-h-screen items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-md animate-slide-up">
          <div className="mb-10 lg:hidden"><div className="inline-flex rounded-xl bg-navy-950 p-3"><Logo /></div></div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-brand-600">Bienvenido</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight text-navy-950">Iniciá sesión</h2>
          <p className="mt-3 text-slate-500">Ingresá con tu cuenta para continuar al portal.</p>
          {!firebaseReady && <div className="mt-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><AlertCircle className="shrink-0" size={19}/><span>Modo demostración activo. Agregá las variables de Firebase para conectar el acceso real.</span></div>}
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block"><span className="mb-2 block text-sm font-bold text-slate-700">Correo electrónico</span><div className="relative"><Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19}/><input value={email} onChange={(e)=>setEmail(e.target.value)} required type="email" placeholder="nombre@empresa.com" className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-amber-100"/></div></label>
            <label className="block"><span className="mb-2 block text-sm font-bold text-slate-700">Contraseña</span><div className="relative"><LockKeyhole className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19}/><input value={password} onChange={(e)=>setPassword(e.target.value)} required type="password" placeholder="••••••••" className="w-full rounded-xl border border-slate-200 py-3.5 pl-12 pr-4 outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-amber-100"/></div></label>
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-950 px-5 py-4 font-bold text-white transition hover:bg-navy-900 disabled:opacity-60">{loading ? <LoaderCircle className="animate-spin" size={20}/> : <>Ingresar <ChevronRight size={19}/></>}</button>
          </form>
        </div>
      </section>
    </main>
  )
}

function DropZone({ type, file, files, onFiles }) {
  const input = useRef(null)
  const isCsv = type === 'csv'
  const count = isCsv ? (file ? 1 : 0) : files.length
  const handle = (selected) => onFiles([...selected])
  return (
    <div onDragOver={(e)=>e.preventDefault()} onDrop={(e)=>{e.preventDefault(); handle(e.dataTransfer.files)}} onClick={()=>input.current.click()} className="group cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-7 text-center transition hover:border-brand-500 hover:bg-amber-50/50">
      <input ref={input} type="file" className="hidden" accept={isCsv ? '.csv,text/csv' : 'image/jpeg,image/png,image/webp'} multiple={!isCsv} onChange={(e)=>handle(e.target.files)}/>
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-white text-navy-900 shadow-sm ring-1 ring-slate-100 group-hover:text-brand-600">{isCsv ? <FileSpreadsheet/> : <Image/>}</div>
      <p className="mt-4 font-bold text-navy-950">{count ? `${count} archivo${count > 1 ? 's' : ''} seleccionado${count > 1 ? 's' : ''}` : isCsv ? 'Arrastrá tu archivo CSV' : 'Arrastrá tus fotografías'}</p>
      <p className="mt-1 text-sm text-slate-500">o hacé clic para explorar · {isCsv ? 'CSV hasta 10 MB' : 'JPG, PNG o WEBP'}</p>
    </div>
  )
}

function Dashboard({ user, onLogout }) {
  const [csv, setCsv] = useState(null)
  const [photos, setPhotos] = useState([])
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const previews = useMemo(() => photos.map(file => ({ file, url: URL.createObjectURL(file) })), [photos])
  useEffect(() => () => previews.forEach(p => URL.revokeObjectURL(p.url)), [previews])

  const chooseCsv = (chosen) => {
    const file = chosen[0]
    if (!file || !file.name.toLowerCase().endsWith('.csv')) { setError('Seleccioná un archivo con formato CSV.'); return }
    if (file.size > 10 * 1024 * 1024) { setError('El CSV no puede superar los 10 MB.'); return }
    Papa.parse(file, { header: true, skipEmptyLines: true, complete: ({data, errors}) => { if(errors.length) setError('El CSV contiene filas que no se pudieron leer.'); else { setCsv(file); setRows(data); setError('') } } })
  }
  const choosePhotos = (chosen) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    const valid = chosen.filter(f => validTypes.includes(f.type) && f.size <= 15 * 1024 * 1024)
    if (valid.length !== chosen.length) setError('Solo se admiten imágenes JPG, PNG o WEBP.')
    setPhotos(current => [...current, ...valid].filter((f,i,a)=>a.findIndex(x=>x.name===f.name&&x.size===f.size)===i))
  }
  const upload = async () => {
    if (!csv || !photos.length) { setError('Adjuntá el CSV y al menos una fotografía.'); return }
    setError(''); setStatus('uploading'); setProgress(5)
    try {
      if (!firebaseReady) { for (let p=15;p<=100;p+=17) { await new Promise(r=>setTimeout(r,180)); setProgress(Math.min(p,100)) } }
      else {
        const batchId = `${Date.now()}-${user.uid}`
        const csvRef = ref(storage, `cargas/${user.uid}/${batchId}/${csv.name}`)
        await uploadBytes(csvRef, csv); setProgress(25)
        const csvUrl = await getDownloadURL(csvRef)
        const uploadedPhotos = []
        for (let i=0;i<photos.length;i++) {
          const photoRef = ref(storage, `cargas/${user.uid}/${batchId}/fotos/${photos[i].name}`)
          await uploadBytes(photoRef, photos[i])
          uploadedPhotos.push({ name: photos[i].name, size: photos[i].size, url: await getDownloadURL(photoRef) })
          setProgress(25 + Math.round(((i+1)/photos.length)*65))
        }
        await addDoc(collection(db, 'cargas'), {
          userId: user.uid,
          userEmail: user.email,
          batchId,
          csv: { name: csv.name, size: csv.size, url: csvUrl },
          photos: uploadedPhotos,
          photoCount: photos.length,
          rowCount: rows.length,
          createdAt: serverTimestamp(),
          status: 'pendiente',
        })
        setProgress(100)
      }
      setStatus('success')
    } catch (e) { console.error(e); setError('Ocurrió un error durante la carga. Intentá nuevamente.'); setStatus('idle') }
  }
  const reset = () => { setCsv(null); setPhotos([]); setRows([]); setStatus('idle'); setProgress(0) }

  return (
    <div className="min-h-screen bg-[#f4f6f8]">
      <header className="bg-navy-950 px-5 py-4 shadow-lg"><div className="mx-auto flex max-w-6xl items-center justify-between"><Logo/><div className="flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-sm font-bold text-white">{user.email}</p><p className="text-xs text-slate-400">Operador</p></div><button onClick={onLogout} title="Cerrar sesión" className="rounded-xl border border-white/10 p-2.5 text-slate-300 transition hover:bg-white/10 hover:text-white"><LogOut size={19}/></button></div></div></header>
      <main className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-8"><p className="text-xs font-bold uppercase tracking-[.22em] text-brand-600">Nueva operación</p><h1 className="mt-2 text-3xl font-black tracking-tight text-navy-950 sm:text-4xl">Carga de documentación</h1><p className="mt-2 text-slate-500">Adjuntá el archivo de datos y las fotografías asociadas.</p></div>
        {status === 'success' ? <section className="animate-slide-up rounded-3xl bg-white p-10 text-center shadow-sm ring-1 ring-slate-100"><div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={34}/></div><h2 className="mt-5 text-2xl font-black text-navy-950">Carga enviada correctamente</h2><p className="mx-auto mt-2 max-w-md text-slate-500">Se procesaron {rows.length} registros y {photos.length} fotografías. La información ya está disponible para el proyecto.</p><button onClick={reset} className="mt-7 rounded-xl bg-navy-950 px-6 py-3 font-bold text-white hover:bg-navy-900">Realizar otra carga</button></section> :
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="space-y-6">
            <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 sm:p-8"><div className="mb-5 flex items-start gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-950 text-sm font-black text-white">1</span><div><h2 className="text-lg font-black text-navy-950">Archivo de datos</h2><p className="text-sm text-slate-500">Seleccioná el CSV que contiene los registros.</p></div></div><DropZone type="csv" file={csv} files={[]} onFiles={chooseCsv}/>{csv && <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50 p-3"><div className="flex min-w-0 items-center gap-3"><FileSpreadsheet className="shrink-0 text-emerald-600" size={21}/><div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800">{csv.name}</p><p className="text-xs text-slate-500">{formatBytes(csv.size)} · {rows.length} registros</p></div></div><button onClick={()=>{setCsv(null);setRows([])}} className="p-2 text-slate-400 hover:text-red-500"><X size={18}/></button></div>}</article>
            <article className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100 sm:p-8"><div className="mb-5 flex items-start gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy-950 text-sm font-black text-white">2</span><div><h2 className="text-lg font-black text-navy-950">Registro fotográfico</h2><p className="text-sm text-slate-500">Podés seleccionar varias imágenes a la vez.</p></div></div><DropZone type="photos" files={photos} onFiles={choosePhotos}/>{previews.length > 0 && <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5">{previews.map(({file,url}, i)=><div key={`${file.name}-${i}`} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100"><img src={url} alt={file.name} className="h-full w-full object-cover"/><button onClick={()=>setPhotos(p=>p.filter((_,idx)=>idx!==i))} className="absolute right-1.5 top-1.5 rounded-lg bg-black/60 p-1.5 text-white opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100"><Trash2 size={14}/></button></div>)}</div>}</article>
          </section>
          <aside className="h-fit rounded-3xl bg-navy-950 p-6 text-white shadow-lg lg:sticky lg:top-6"><h2 className="text-lg font-black">Resumen de carga</h2><div className="mt-6 space-y-4"><div className="flex justify-between border-b border-white/10 pb-4"><span className="text-sm text-slate-400">Registros CSV</span><strong>{rows.length}</strong></div><div className="flex justify-between border-b border-white/10 pb-4"><span className="text-sm text-slate-400">Fotografías</span><strong>{photos.length}</strong></div><div className="flex justify-between"><span className="text-sm text-slate-400">Peso total</span><strong>{formatBytes((csv?.size||0)+photos.reduce((a,f)=>a+f.size,0))}</strong></div></div>{error && <div className="mt-5 flex gap-2 rounded-xl bg-red-500/10 p-3 text-sm text-red-200"><AlertCircle className="shrink-0" size={18}/>{error}</div>}{status === 'uploading' && <div className="mt-6"><div className="mb-2 flex justify-between text-xs"><span>Enviando archivos...</span><span>{progress}%</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-500 transition-all" style={{width:`${progress}%`}}/></div></div>}<button onClick={upload} disabled={status==='uploading'||!csv||!photos.length} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3.5 font-black text-navy-950 transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40">{status==='uploading'?<LoaderCircle className="animate-spin" size={20}/>:<><UploadCloud size={20}/>Enviar carga</>}</button><p className="mt-4 text-center text-[11px] leading-5 text-slate-500">Los archivos se almacenan de forma segura en Firebase.</p></aside>
        </div>}
      </main>
    </div>
  )
}

export default function App() {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(firebaseReady)
  useEffect(() => { if (!auth) return; return onAuthStateChanged(auth, current => { setUser(current); setChecking(false) }) }, [])
  if (checking) return <div className="grid min-h-screen place-items-center bg-navy-950"><LoaderCircle className="animate-spin text-brand-500" size={34}/></div>
  const logout = async () => { if (auth) await signOut(auth); else setUser(null) }
  return user ? <Dashboard user={user} onLogout={logout}/> : <Login onDemo={(demo)=>setUser({...demo, uid:'demo-user'})}/>
}
