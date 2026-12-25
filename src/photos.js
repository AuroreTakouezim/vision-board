import { supabase } from './supabase.js'

// Garde les liens en mémoire (pas dans le navigateur) pour éviter que les photos clignotent
const cache = new Map()

export async function liensPhotos(chemins) {
  const manquants = chemins.filter((c) => !(cache.get(c)?.fin > Date.now()))
  if (manquants.length) {
    const { data } = await supabase.storage.from('photos').createSignedUrls(manquants, 3600)
    data?.forEach((l) => l.signedUrl && cache.set(l.path, { url: l.signedUrl, fin: Date.now() + 3000000 }))
  }
  return Object.fromEntries(chemins.map((c) => [c, cache.get(c)?.url]))
}
