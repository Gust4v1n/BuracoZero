import { createClient } from '@supabase/supabase-js'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env
export const supabase = url && key ? createClient(url, key) : null
export const demoUser = { id: 'demo', email: 'demo@buracozero.example' }
const storageKey = 'buracozero-relatos'
const samples = [
  { id: 'exemplo-1', user_id: demoUser.id, tipo: 'Buraco', rua_referencia: 'Rua das Palmeiras, 120', latitude: -23.5505, longitude: -46.6333 },
  { id: 'exemplo-2', user_id: 'vizinho', tipo: 'Poste apagado', rua_referencia: 'Praça das Acácias', latitude: -23.551, longitude: -46.634 },
]

const table = () => supabase.from('problemas_via')
const readLocal = () => JSON.parse(localStorage.getItem(storageKey) ?? 'null') ?? samples

export async function listReports() {
  if (!supabase) return readLocal()
  const { data, error } = await table().select('*').order('rua_referencia')
  if (error) throw error
  return data
}

export async function saveReport(report, userId, id) {
  if (supabase) {
    const query = id
      ? table().update(report).eq('id', id).eq('user_id', userId)
      : table().insert({ ...report, user_id: userId })
    const { data, error } = await query.select().single()
    if (error) throw error
    return data
  }
  const current = readLocal()
  const saved = { ...report, id: id ?? crypto.randomUUID(), user_id: userId }
  localStorage.setItem(storageKey, JSON.stringify(id
    ? current.map(item => item.id === id ? saved : item)
    : [saved, ...current]))
  return saved
}

export async function deleteReport(id, userId) {
  if (supabase) {
    const { error } = await table().delete().eq('id', id).eq('user_id', userId).select('id').single()
    if (error) throw error
    return
  }
  localStorage.setItem(storageKey, JSON.stringify(readLocal().filter(item => item.id !== id || item.user_id !== userId)))
}

