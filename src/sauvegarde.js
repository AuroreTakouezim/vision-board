import { supabase } from './supabase.js'
import { ok, aujourdhui } from './outils.js'

// L'ordre compte : les objectifs avant leurs étapes, etc.
const tables = { reglages: ['id'], objectifs: ['id'], etapes: ['id'], habitudes: ['id'],
  coches: ['habitude_id', 'jour'], taches: ['id'], journees: ['jour'], bilans: ['mois'], photos: ['id'],
  recettes: ['id'], menus: ['jour'], courses: ['id'],
  enveloppes: ['id'], allocations: ['mois', 'enveloppe_id'], depenses: ['id'], revenus: ['mois'], epargnes: ['mois'],
  focus: ['id'] }

export async function exporter() {
  const copie = {}
  for (const [table, cles] of Object.entries(tables)) {
    copie[table] = []
    // Supabase limite à 1000 lignes par demande : on lit par paquets
    for (let de = 0; ; de += 1000) {
      let requete = supabase.from(table).select('*').range(de, de + 999)
      cles.forEach((c) => (requete = requete.order(c)))
      const lignes = await ok(requete)
      copie[table].push(...lignes)
      if (lignes.length < 1000) break
    }
  }
  const lien = document.createElement('a')
  lien.href = URL.createObjectURL(new Blob([JSON.stringify(copie)], { type: 'application/json' }))
  lien.download = `sauvegarde-carnet-${aujourdhui()}.json`
  lien.click()
  setTimeout(() => URL.revokeObjectURL(lien.href), 1000)
}

// Remet ce qui est dans le fichier, sans rien effacer d'autre
export async function restaurer(fichier) {
  const copie = JSON.parse(await fichier.text())
  if (!Array.isArray(copie.objectifs)) throw new Error('Ce n’est pas une sauvegarde de ton carnet.')
  for (const table of Object.keys(tables)) {
    for (let i = 0; i < (copie[table]?.length ?? 0); i += 500)
      await ok(supabase.from(table).upsert(copie[table].slice(i, i + 500)))
  }
}
