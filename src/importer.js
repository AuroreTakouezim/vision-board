import { supabase } from './supabase.js'
import { lireAncien } from './lireAncien.js'

// Supabase renvoie les erreurs sans les « lancer » : on le fait ici
async function ok(requete) {
  const { data, error } = await requete
  if (error) throw new Error(error.message)
  return data
}

export async function importer(fichier, avancer) {
  const { images, objectifs, accueil } = lireAncien(await fichier.text())
  const { count } = await supabase.from('objectifs').select('*', { count: 'exact', head: true })
  if (count !== 0) throw new Error('La base n’est pas vide : import annulé.')

  const envoyees = []
  try {
    for (const [position, ligne] of objectifs.entries()) {
      const [cle, titre, sous_titre, ids, etapes = [], habitudes = []] = ligne
      avancer(`Objectif ${position + 1} sur ${objectifs.length}…`)
      const objectif = await ok(supabase.from('objectifs')
        .insert({ cle, titre, sous_titre, position }).select().single())
      const lignes = (noms) => noms.map((nom, i) => ({ objectif_id: objectif.id, titre: nom, position: i }))
      if (etapes.length) await ok(supabase.from('etapes').insert(lignes(etapes)))
      if (habitudes.length) await ok(supabase.from('habitudes').insert(lignes(habitudes)))

      for (const [i, id] of ids.entries()) {
        const image = await (await fetch(images[id])).blob()
        const chemin = `${cle}/${id}.${image.type.split('/')[1]}`
        await ok(supabase.storage.from('photos').upload(chemin, image, { upsert: true, contentType: image.type }))
        envoyees.push(chemin)
        await ok(supabase.from('photos').insert({ objectif_id: objectif.id, chemin, position: i }))
      }
    }
    if (accueil) await ok(supabase.from('reglages').upsert({ id: true, ...accueil }))
  } catch (erreur) {
    // En cas d'échec, on annule tout pour pouvoir recommencer proprement
    await supabase.from('objectifs').delete().not('id', 'is', null)
    if (envoyees.length) await supabase.storage.from('photos').remove(envoyees)
    throw erreur
  }
}
