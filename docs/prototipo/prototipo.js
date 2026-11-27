const byId = id => document.getElementById(id)
const form = byId('report-form')
const coordinates = '-23.55050, -46.63330'
let reports = [
  { id: 1, tipo: 'Buraco', rua: 'Rua das Palmeiras, 120', gps: true, own: true },
  { id: 2, tipo: 'Poste apagado', rua: 'Praça das Acácias', gps: true, own: false },
]
let nextId = 3
let editing = null
let photo = false
let gps = false
let signup = false

function updateEvidence() {
  byId('photo-state').textContent = photo ? 'Foto de exemplo adicionada' : 'Simular câmera'
  byId('gps-state').textContent = gps ? coordinates : 'Simular GPS'
}

function openReport(report = null) {
  editing = report?.id ?? null
  form.elements.tipo.value = report?.tipo ?? 'Buraco'
  form.elements.rua.value = report?.rua ?? ''
  photo = Boolean(report?.photo)
  gps = Boolean(report?.gps)
  byId('report-title').textContent = editing ? 'Editar relato' : 'Reportar Via'
  byId('report-submit').textContent = editing ? 'Salvar alterações →' : 'Publicar relato →'
  updateEvidence()
  location.hash = 'reportar'
}

function element(tag, className, value) {
  const node = document.createElement(tag)
  node.className = className
  if (value) node.textContent = value
  return node
}

function renderFeed() {
  const cards = reports.map(report => {
    const card = element('article', 'card')
    const body = element('div', 'card-body')
    const row = element('div', 'flex items-center gap-3')
    const title = element('div', '')
    title.append(element('p', 'tag', report.tipo), element('h3', '', report.rua))
    row.append(element('span', 'tile', report.tipo === 'Buraco' ? '△' : '☼'), title)
    body.append(row)
    if (report.gps) body.append(element('p', 'coords', '◎ ' + coordinates))
    if (report.photo) body.append(element('p', 'coords', '▣ Foto de exemplo anexada'))
    if (report.own) {
      const actions = element('div', 'actions')
      const edit = element('button', '', 'Editar')
      const remove = element('button', '', 'Excluir')
      edit.onclick = () => openReport(report)
      remove.onclick = () => {
        if (!window.confirm('Excluir este relato?')) return
        reports = reports.filter(item => item.id !== report.id)
        renderFeed()
      }
      actions.append(edit, remove)
      body.append(actions)
    }
    card.append(body)
    return card
  })
  byId('reports').replaceChildren(...cards)
  byId('count').textContent = reports.length
}

function navigate() {
  const tabs = ['login', 'feed', 'reportar']
  const hash = location.hash.slice(1)
  const current = tabs.includes(hash) ? hash : 'login'
  for (const tab of tabs) byId(tab).hidden = tab !== current
  byId('logout').hidden = current === 'login'
  if (current === 'feed') renderFeed()
  window.scrollTo(0, 0)
}

byId('auth').onsubmit = event => {
  event.preventDefault()
  event.currentTarget.reset()
  location.hash = 'feed'
}
byId('auth-toggle').onclick = () => {
  signup = !signup
  byId('auth-title').textContent = signup ? 'Criar conta' : 'Entre na sua conta'
  byId('auth-submit').textContent = signup ? 'Cadastrar →' : 'Entrar →'
  byId('auth-toggle').textContent = signup ? 'Já tem conta? Entrar' : 'Ainda não tem conta? Cadastre-se'
}
byId('new').onclick = () => openReport()
byId('photo').onclick = () => { photo = true; updateEvidence() }
byId('gps').onclick = () => { gps = true; updateEvidence() }
form.onsubmit = event => {
  event.preventDefault()
  const rua = form.elements.rua.value.trim()
  if (!rua) {
    form.elements.rua.focus()
    return
  }
  const report = { id: editing ?? nextId++, tipo: form.elements.tipo.value, rua, photo, gps, own: true }
  reports = editing ? reports.map(item => item.id === editing ? report : item) : [report, ...reports]
  location.hash = 'feed'
}
window.addEventListener('hashchange', navigate)
navigate()

