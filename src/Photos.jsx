import { useState } from 'react'
import { supabase } from './supabase.js'
import { ok } from './outils.js'
import { Supprimer, bouton } from './Elements.jsx'

// Réduit l'image avant l'envoi. La redessiner efface aussi les infos cachées (lieu, date)
async function preparer(fichier) {
  const image = await createImageBitmap(fichier).catch(() => {
    throw new Error(`« ${fichier.name} » : format non lu. Utilise une photo JPG ou PNG.`)
  })
  const echelle = Math.min(1, 1600 / Math.max(image.width, image.height))
  const toile = document.createElement('canvas')
  toile.width = Math.round(image.width * echelle)
  toile.height = Math.round(image.height * echelle)
  toile.getContext('2d').drawImage(image, 0, 0, toile.width, toile.height)
  return new Promise((fini) => toile.toBlob(fini, 'image/jpeg', 0.85))
}

export default function Photos({ objectif: o, faire }) {
  const [etat, setEtat] = useState('')
  const positions = o.photos.map((p) => p.position)

  async function ajouter(e) {
    const fichiers = [...e.target.files]
    e.target.value = ''
    let position = Math.max(-1, ...positions)
    await faire(async () => {
      try {
        for (const [i, fichier] of fichiers.entries()) {
          setEtat(`Envoi ${i + 1} sur ${fichiers.length}…`)
          const chemin = `${o.cle}/${crypto.randomUUID()}.jpg`
          await ok(supabase.storage.from('photos').upload(chemin, await preparer(fichier), { contentType: 'image/jpeg' }))
          try {
            await ok(supabase.from('photos').insert({ objectif_id: o.id, chemin, position: ++position }))
          } catch (erreur) {
            await supabase.storage.from('photos').remove([chemin]) // pas de fichier orphelin
            throw erreur
          }
        }
      } finally {
        setEtat('')
      }
    })
  }

  const principale = (p) => faire(() => ok(supabase.from('photos').update({ position: Math.min(...positions) - 1 }).eq('id', p.id)))
  const supprimer = (p) => faire(async () => {
    await ok(supabase.from('photos').delete().eq('id', p.id))
    await ok(supabase.storage.from('photos').remove([p.chemin]))
  })

  return (
    <details className="rounded-3xl border border-or bg-poudre p-4">
      <summary className="cursor-pointer text-center font-titre text-2xl italic">Gérer mes photos</summary>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {o.photos.map((p, i) => (
          <figure key={p.id} className="flex flex-col items-center gap-1">
            {p.url ? <img src={p.url} alt={`Photo ${i + 1}`} className="h-40 w-full rounded-t-full object-cover" />
              : <p className="flex h-40 items-center text-sm">Image manquante</p>}
            {i === 0 ? <figcaption className="py-2 text-sm">★ Principale</figcaption>
              : <button onClick={() => principale(p)} className="py-2 text-sm underline">Mettre en premier</button>}
            <Supprimer nom={`la photo ${i + 1}`} action={() => supprimer(p)} />
          </figure>
        ))}
      </div>
      <label className={`${bouton} mt-4 block cursor-pointer text-center`}>
        {etat || 'Ajouter des photos'}
        <input type="file" accept="image/*" multiple disabled={!!etat} className="sr-only" onChange={ajouter} />
      </label>
    </details>
  )
}
