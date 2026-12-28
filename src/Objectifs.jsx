import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { importer } from './importer.js'
import { ok } from './outils.js'
import { Ajout } from './Elements.jsx'
import Objectif from './Objectif.jsx'
import { liensPhotos } from './photos.js'

export default function Objectifs({ initial = null }) {
  const [liste, setListe] = useState(null) // null = en cours de chargement
  const [message, setMessage] = useState('')
  const [occupe, setOccupe] = useState(false)
  const [ouvert, setOuvert] = useState(initial) // l'objectif affiché

  // Fait une modification, puis recharge. Renvoie true si tout va bien
  async function faire(action) {
    try {
      setMessage('')
      await action()
      await charger()
      return true
    } catch (erreur) {
      setMessage('Échec : ' + erreur.message)
      return false
    }
  }

  async function charger() {
    const { data, error } = await supabase.from('objectifs')
      .select('*, etapes(*), habitudes(*), photos(id, chemin, position)').order('position')
    if (error) return setMessage(error.message)
    const chemins = data.flatMap((o) => o.photos.map((p) => p.chemin))
    const url = await liensPhotos(chemins)
    setListe(data.map((o) => {
      const photos = o.photos.sort((a, b) => a.position - b.position).map((p) => ({ ...p, url: url[p.chemin] }))
      return { ...o, photos, images: photos.map((p) => p.url).filter(Boolean) }
    }))
  }

  useEffect(() => { charger() }, [])

  async function choisir(e) {
    const fichier = e.target.files[0]
    e.target.value = ''
    if (!fichier) return
    setOccupe(true)
    try {
      await importer(fichier, setMessage)
      setMessage('Import terminé ✦')
      await charger()
    } catch (erreur) {
      setMessage('Échec : ' + erreur.message)
    }
    setOccupe(false)
  }

  const choisi = liste?.find((o) => o.id === ouvert)
  if (choisi)
    return (
      <div className="mt-6">
        {message && <p role="alert">{message}</p>}
        <Objectif key={choisi.id} objectif={choisi} autres={liste.filter((o) => o.id !== choisi.id)} faire={faire} retour={() => setOuvert(null)} />
      </div>
    )

  const creer = (titre) => faire(() => ok(supabase.from('objectifs')
    .insert({ cle: crypto.randomUUID(), titre, position: Math.max(-1, ...liste.map((o) => o.position)) + 1 })))

  return (
    <div className="mt-6 space-y-6">
      {message && <p role="status">{message}</p>}
      {liste === null && <p>Chargement…</p>}
      {liste?.length === 0 && !occupe && (
        <label className="block cursor-pointer rounded-full bg-prune px-5 py-3 font-bold text-nacre">
          Choisir mon ancien index.html
          <input type="file" accept=".html" className="sr-only" onChange={choisir} />
        </label>
      )}
      <div className="grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
        {liste?.map((o) => {
          const faites = o.etapes.filter((e) => e.faite_le).length
          const p = o.etapes.length ? Math.round((100 * faites) / o.etapes.length) : 0
          const prochaine = [...o.etapes].sort((a, b) => a.position - b.position).find((e) => !e.faite_le)
          return (
            <button key={o.id} onClick={() => setOuvert(o.id)} className="overflow-hidden rounded-3xl border border-or bg-white text-left">
              {o.images[0] && <img src={o.images[0]} alt="" className="h-44 w-full object-cover" />}
              <span className="block space-y-2 p-4">
                <span className="block font-titre text-3xl italic">{o.titre}</span>
                <span className="block text-sm opacity-70">{o.sous_titre}</span>
                <span className="block h-2 rounded-full bg-poudre"><span className="block h-2 rounded-full bg-or" style={{ width: p + '%' }} /></span>
                <span className="block text-sm">{p} % · {faites}/{o.etapes.length} étapes · {o.habitudes.length} habitudes</span>
                {prochaine && <span className="block text-sm"><b>Prochaine :</b> {prochaine.titre}</span>}
              </span>
            </button>
          )
        })}
      </div>
      {liste && <Ajout texte="Nouvel objectif" action={creer} />}
    </div>
  )
}
