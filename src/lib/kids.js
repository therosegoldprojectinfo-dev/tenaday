import { supabase } from './supabaseClient'

export async function getKids() {
  const { data: { user } } = await supabase.auth.getUser()
  const { data, error } = await supabase
    .from('kid_profiles')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function createKid(name) {
  // Uses SECURITY DEFINER RPC — client cannot supply coin_balance
  const { data: kidId, error } = await supabase.rpc('create_kid_for_family', { p_name: name })
  if (error) throw error
  // Fetch the full kid row after creation
  const { data, error: fetchErr } = await supabase
    .from('kid_profiles')
    .select('*')
    .eq('id', kidId)
    .single()
  if (fetchErr) throw fetchErr
  return data
}

export async function getKidProfile(kidId) {
  const { data, error } = await supabase
    .from('kid_profiles')
    .select('*')
    .eq('id', kidId)
    .single()
  if (error) throw error
  return data
}

export async function updateKidStreak(kidId) {
  const { data, error } = await supabase.rpc('update_kid_streak', { kid_id: kidId })
  if (error) throw error
  return data
}

// Saves the Numio+ Customization fields (country/region/grade) that
// feed curriculum alignment (Phase B). The DB grants UPDATE on these
// 3 columns + name only — see education_profile.sql.
export async function updateKidEducationProfile(kidId, { country, region, grade }) {
  const { data, error } = await supabase
    .from('kid_profiles')
    .update({ country, region: region || null, grade })
    .eq('id', kidId)
    .select()
    .single()
  if (error) throw error
  return data
}

// ── Age (5-12) ────────────────────────────────────────────────
export const AGES = [5, 6, 7, 8, 9, 10, 11, 12]

// Age today: the age entered, plus one for every 12 months since. null if unknown.
export function currentAge(kid) {
  if (!kid?.age) return null
  const years = kid.age_set_at ? Math.floor((Date.now() - new Date(kid.age_set_at)) / 31557600000) : 0
  return Math.min(12, kid.age + Math.max(0, years))
}

export async function saveKidAge(kidId, age) {
  const { data, error } = await supabase
    .from('kid_profiles')
    .update({ age, age_set_at: new Date().toISOString() })
    .eq('id', kidId)
    .select('*')
    .single()
  if (error) throw error
  return data
}
