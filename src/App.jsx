import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera as CameraIcon, Construction, Crosshair, Lightbulb, LogOut, MapPin, Pencil, Plus, Trash2 } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { Geolocation } from '@capacitor/geolocation'
import { deleteReport, demoUser, listReports, saveReport, supabase } from './data'

const types = [
  { label: 'Buraco', icon: Construction },
  { label: 'Poste apagado', icon: Lightbulb },
]
const blank = { tipo: 'Buraco', rua_referencia: '', foto_base64: null, latitude: null, longitude: null }

function Brand() {
  return <div className="brand"><span className="brand-icon"><MapPin size={21} /></span><span>BuracoZero <small>ASFALTO</small></span></div>
}

function Login({ enterDemo }) {
  const [signup, setSignup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const credentials = { email: form.get('email').trim(), password: form.get('password') }
    setBusy(true)
    setMessage('')
    try {
      const { data, error } = await (signup ? supabase.auth.signUp(credentials) : supabase.auth.signInWithPassword(credentials))
      if (error) throw error
      if (signup && !data.session) setMessage('Confira seu e-mail para confirmar a conta.')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return <>
    <div className="login-hero">
      <div className="road" aria-hidden="true" />
      <MapPin className="hero-pin" size={72} strokeWidth={1.4} aria-hidden="true" />
      <h1>Ruas mais<br />seguras.</h1>
      <p>Reporte buracos e postes apagados no seu bairro.</p>
    </div>
    <section className="content login-content">
      <h2>{signup ? 'Criar conta' : 'Entre na sua conta'}</h2>
      <form onSubmit={supabase ? submit : event => { event.preventDefault(); enterDemo() }} className="stack">
        <label>E-mail<input name="email" type="email" required={Boolean(supabase)} autoComplete="email" placeholder="voce@exemplo.com" /></label>
        <label>Senha<input name="password" type="password" minLength={supabase ? 6 : undefined} required={Boolean(supabase)} autoComplete={signup ? 'new-password' : 'current-password'} placeholder="Sua senha" /></label>
        {message && <p role="status" className="status">{message}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Aguarde…' : signup ? 'Cadastrar' : 'Entrar'} <ArrowRight size={19} /></button>
      </form>
      <button className="text-button" onClick={() => { setSignup(!signup); setMessage('') }}>{signup ? 'Já tem conta? Entrar' : 'Ainda não tem conta? Cadastre-se'}</button>
      {!supabase && <p className="demo-note">Modo demonstração · Entre sem preencher os campos.</p>}
    </section>
  </>
}

function Feed({ reports, userId, busy, openReport, remove, reload }) {
  return <section className="content">
    {!supabase && <p className="eyebrow">MODO DEMONSTRAÇÃO</p>}
    <h1>Feed do Bairro</h1>
    <p className="subtitle">Ocorrências compartilhadas pela comunidade.</p>
    <button className="primary mt-5" disabled={busy} onClick={() => openReport()}><Plus size={20} /> Novo relato</button>
    <div className="feed-heading"><h2>Ocorrências</h2><span>{reports.length}</span></div>
    {busy && <p role="status">Carregando…</p>}
    {!busy && reports.length === 0 && <p className="status">Ainda não há ocorrências.</p>}
    <div className="stack">
      {reports.map(report => {
        const Icon = types.find(type => type.label === report.tipo)?.icon ?? MapPin
        return <article key={report.id} className="card">
          {report.foto_base64 && <img className="report-image" src={photoUrl(report.foto_base64)} alt={`Evidência do relato: ${report.tipo}`} />}
          <div className="card-body">
            <div className="flex items-center gap-3">
              <span className="tile"><Icon size={21} /></span>
              <div><p className="tag">{report.tipo}</p><h3>{report.rua_referencia || 'Sem referência'}</h3></div>
            </div>
            {report.latitude != null && report.longitude != null && <p className="coords"><MapPin size={14} />{report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}</p>}
            {report.user_id === userId && <div className="actions">
              <button disabled={busy} onClick={() => openReport(report)}><Pencil size={15} /> Editar</button>
              <button disabled={busy} onClick={() => remove(report.id)}><Trash2 size={15} /> Excluir</button>
            </div>}
          </div>
        </article>
      })}
    </div>
    <button className="text-button" disabled={busy} onClick={reload}>Atualizar feed</button>
  </section>
}

function photoUrl(photo) {
  return photo.startsWith('data:') ? photo : `data:image/jpeg;base64,${photo}`
}

async function encodePhoto(file) {
  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * scale))
    canvas.height = Math.max(1, Math.round(image.height * scale))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.7)
  } finally {
    image.close()
  }
}

function Report({ initial, close, publish, busy }) {
  const [form, setForm] = useState(() => initial
    ? Object.fromEntries(Object.keys(blank).map(key => [key, initial[key] ?? blank[key]]))
    : blank)
  const [working, setWorking] = useState('')
  const [notice, setNotice] = useState('')
  const fileInput = useRef(null)
  const update = values => setForm(previous => ({ ...previous, ...values }))

  async function run(action, task) {
    setNotice('')
    setWorking(action)
    try {
      update(await task())
    } catch {
      setNotice(action === 'gps'
        ? 'Localização indisponível. Verifique a permissão e tente novamente.'
        : 'Não foi possível obter a foto. Tente novamente.')
    } finally {
      setWorking('')
    }
  }

  function takePhoto() {
    if (!Capacitor.isNativePlatform()) return fileInput.current.click()
    return run('foto', async () => {
      const photo = await Camera.getPhoto({
        source: CameraSource.Camera, resultType: CameraResultType.DataUrl,
        quality: 65, width: 1000, height: 1000, correctOrientation: true,
      })
      if (!photo.dataUrl) throw new Error('Foto vazia')
      return { foto_base64: photo.dataUrl }
    })
  }

  function locate() {
    return run('gps', async () => {
      if (Capacitor.isNativePlatform()) {
        const permissions = await Geolocation.requestPermissions({ permissions: ['location'] })
        if (permissions.location !== 'granted' && permissions.coarseLocation !== 'granted') throw new Error('Sem permissão')
      }
      const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 })
      return { latitude: coords.latitude, longitude: coords.longitude }
    })
  }

  return <section className="content">
    <button className="back" disabled={busy || Boolean(working)} onClick={close}><ArrowLeft size={17} /> Voltar ao feed</button>
    <h1>{initial ? 'Editar relato' : 'Reportar Via'}</h1>
    <p className="subtitle">Registre o problema com foto e localização.</p>
    <form className="stack report-form" onSubmit={event => {
      event.preventDefault()
      const rua_referencia = form.rua_referencia.trim()
      if (!rua_referencia) return setNotice('Informe a rua ou uma referência.')
      if (supabase && (!form.foto_base64 || form.latitude == null || form.longitude == null)) {
        return setNotice('Adicione uma foto e capture a localização para publicar.')
      }
      setNotice('')
      publish({ ...form, rua_referencia }, initial?.id)
    }}>
      <fieldset>
        <legend>Tipo de ocorrência</legend>
        <div className="type-options">
          {types.map(({ label, icon: Icon }) => <label className="type" key={label}>
            <input type="radio" name="tipo" checked={form.tipo === label} onChange={() => update({ tipo: label })} />
            <span><Icon size={20} />{label}</span>
          </label>)}
        </div>
      </fieldset>
      <label>Rua ou ponto de referência<input value={form.rua_referencia} onChange={event => update({ rua_referencia: event.target.value })} required maxLength={180} placeholder="Ex.: Rua das Palmeiras, 120" /></label>
      <div className="evidence">
        <h2>Evidências</h2>
        <input ref={fileInput} type="file" accept="image/*" capture="environment" hidden onChange={event => {
          const file = event.target.files[0]
          event.target.value = ''
          if (file) run('foto', async () => ({ foto_base64: await encodePhoto(file) }))
        }} />
        <button type="button" className="evidence-row" disabled={busy || Boolean(working)} onClick={takePhoto}>
          <span className="tile"><CameraIcon size={20} /></span><span><strong>{form.foto_base64 ? 'Trocar foto' : 'Adicionar foto'}</strong><small>{working === 'foto' ? 'Carregando…' : 'Câmera do dispositivo'}</small></span>
        </button>
        {form.foto_base64 && <img className="report-image" src={photoUrl(form.foto_base64)} alt="Prévia da foto do relato" />}
        <button type="button" className="evidence-row" disabled={busy || Boolean(working)} onClick={locate}>
          <span className="tile"><Crosshair size={20} /></span><span><strong>{form.latitude != null ? 'Atualizar localização' : 'Capturar localização'}</strong><small>{working === 'gps' ? 'Buscando GPS…' : form.latitude != null ? `${form.latitude.toFixed(5)}, ${form.longitude.toFixed(5)}` : 'GPS do dispositivo'}</small></span>
        </button>
      </div>
      {notice && <p role="alert" className="status">{notice}</p>}
      <button className="primary" disabled={busy || Boolean(working)}>{busy ? 'Salvando…' : initial ? 'Salvar alterações' : 'Publicar relato'} <ArrowRight size={19} /></button>
      {!supabase && <p className="demo-note">Na demonstração, foto e GPS são opcionais.</p>}
    </form>
  </section>
}

export default function App() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!supabase)
  const [reports, setReports] = useState([])
  const [editing, setEditing] = useState(undefined)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      if (!session) {
        setReports([])
        setEditing(undefined)
        setBusy(false)
        setMessage('')
      }
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    let active = true
    setBusy(true)
    listReports()
      .then(data => { if (active) setReports(data) })
      .catch(error => { if (active) setMessage(error.message) })
      .finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [userId])

  async function run(task) {
    setBusy(true)
    setMessage('')
    try {
      await task()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  function openReport(report = null) {
    setMessage('')
    setEditing(report)
    window.scrollTo(0, 0)
  }

  return <main className="app">
    <header><Brand />{user && <button className="logout" disabled={busy} onClick={() => run(async () => {
      if (supabase) {
        const { error } = await supabase.auth.signOut()
        if (error) throw error
      }
      setUser(null)
      setReports([])
      setEditing(undefined)
    })}><LogOut size={18} /> Sair</button>}</header>
    {message && <p role="alert" className="status global-status">{message}</p>}
    {!ready ? <p className="content" role="status">Carregando…</p>
      : !user ? <Login enterDemo={() => setUser(demoUser)} />
      : editing === undefined ? <Feed reports={reports} userId={userId} busy={busy}
        openReport={openReport} reload={() => run(async () => setReports(await listReports()))}
        remove={id => {
          if (window.confirm('Excluir este relato?')) run(async () => {
            await deleteReport(id, userId)
            setReports(current => current.filter(item => item.id !== id))
          })
        }} />
      : <Report initial={editing} busy={busy} close={() => { setEditing(undefined); setMessage('') }}
        publish={(form, id) => run(async () => {
          const saved = await saveReport(form, userId, id)
          setReports(current => id ? current.map(item => item.id === id ? saved : item) : [saved, ...current])
          setEditing(undefined)
        })} />}
  </main>
}

