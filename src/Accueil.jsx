import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { ok } from './outils.js'
import { liensPhotos } from './photos.js'
import { exporter, restaurer } from './sauvegarde.js'
import { useAujourdhui, dire } from './dates.js'
import { Texte, champ } from './Elements.jsx'

export default function Accueil({ ouvrir }) {
  const auj = useAujourdhui()
  const [d, setD] = useState(null)
  const [vue, setVue] = useState(0)
  const [message, setMessage] = useState('')

  async function charger() {
    try {
      const [reglages, objectifs] = await Promise.all([
        ok(supabase.from('reglages').select('*')),
        ok(supabase.from('objectifs').select('id, titre, etapes(faite_le), photos(chemin, position)').order('position')),
      ])
      const liens = await liensPhotos(objectifs.flatMap((o) => o.photos.map((p) => p.chemin)))
      const avecImages = objectifs.map((o) => ({ ...o,
        images: [...o.photos].sort((a, b) => a.position - b.position).map((p) => liens[p.chemin]).filter(Boolean) }))
      setD({ r: reglages[0] ?? {}, objectifs: avecImages, images: avecImages.flatMap((o) => o.images) })
    } catch (e) { setMessage(e.message) }
  }
  useEffect(() => { charger() }, [])

  const total = d?.images.length ?? 0
  useEffect(() => {
    if (total < 2) return
    const minuteur = setInterval(() => setVue((v) => (v + 1) % total), 4000)
    return () => clearInterval(minuteur)
  }, [total])

  async function faire(action, reussite) {
    try { setMessage('Un instant…'); await action(); await charger(); setMessage(reussite) }
    catch (e) { setMessage('Échec : ' + e.message) }
  }
  const garder = (valeurs) => faire(() => ok(supabase.from('reglages').upsert({ id: true, ...valeurs })), '')

  if (!d) return <p className="p-8 text-center">{message || 'Chargement…'}</p>
  const pct = (etapes) => (etapes.length ? Math.round((100 * etapes.filter((e) => e.faite_le).length) / etapes.length) : 0)
  const global = pct(d.objectifs.flatMap((o) => o.etapes))
  const reste = Math.round((new Date(auj.slice(0, 4) + '-12-31T12:00') - new Date(auj + 'T12:00')) / 86400000)
  const bandeau = d.objectifs.map((o) => o.titre + ' ✦ ').join('')

  return (
    <div className="pb-8 text-center">
      <header className="relative h-[82dvh] overflow-hidden bg-prune">
        {d.images.map((src, i) => (
          <img key={src} src={src} alt="" className={`absolute inset-0 size-full object-cover transition-all duration-[1800ms] ${i === vue % total ? 'scale-110 opacity-100' : 'scale-100 opacity-0'}`} />
        ))}
        <div className="pointer-events-none absolute inset-3 rounded-t-[10rem] border border-or" />
        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-prune via-prune/80 to-transparent px-5 pt-32 pb-8 text-nacre">
          <Texte valeur={d.r.sous_titre ?? ''} nom="Sous-titre" className="w-full bg-transparent text-center text-sm uppercase tracking-[0.3em]" enregistrer={(sous_titre) => garder({ sous_titre })} />
          <Texte valeur={d.r.titre ?? ''} nom="Titre" className="w-full bg-transparent text-center font-titre text-7xl italic" enregistrer={(titre) => garder({ titre })} />
          <p className="mt-2 text-sm">{dire(auj, { weekday: 'long', day: 'numeric', month: 'long' })} · {reste} jours avant la fin de l’année</p>
        </div>
      </header>

      <div className="overflow-hidden bg-prune py-3 font-titre text-2xl whitespace-nowrap text-or italic" aria-hidden="true">
        <div className="defile"><span>{bandeau}</span><span>{bandeau}</span></div>
      </div>

      <section className="px-4 py-8">
        <p className="font-titre text-7xl">{global}<span className="text-3xl">%</span></p>
        <p className="text-sm uppercase tracking-[0.3em]">de mon année</p>
        <div className="mt-4 flex justify-center gap-1" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} style={{ animationDelay: i * 80 + 'ms' }} className={`perle size-6 rounded-full border border-or ${i < Math.round(global / 10) ? 'bg-or' : 'bg-white'}`} />
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 px-3 sm:grid-cols-3">
        {d.objectifs.map((o, i) => (
          <button key={o.id} onClick={() => ouvrir(o.id)}
            className={`relative h-64 overflow-hidden border border-or bg-prune text-nacre ${i % 4 === 0 || i % 4 === 3 ? 'rounded-t-full' : 'rounded-3xl'}`}>
            {o.images[0] && <img src={o.images[0]} alt="" className="absolute inset-0 size-full object-cover" />}
            <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-prune to-transparent px-2 pt-12 pb-3">
              <span className="block font-titre text-2xl italic">{o.titre}</span>
              <span className="text-xs">{pct(o.etapes)} %</span>
            </span>
          </button>
        ))}
      </section>

      <section className="mt-10 px-4">
        <h2 className="font-titre text-4xl italic">Ma lettre</h2>
        <textarea rows="6" defaultValue={d.r.lettre ?? ''} aria-label="Ma lettre" placeholder="Chère moi…"
          className={champ.replace('rounded-full', 'rounded-3xl')} onBlur={(e) => e.target.value !== (d.r.lettre ?? '') && garder({ lettre: e.target.value })} />
      </section>
      <section className="mt-8 space-y-3 px-4 text-sm">
        <button onClick={() => faire(exporter, 'Sauvegarde téléchargée ✦')} className="rounded-full border border-or px-5 py-3">Sauvegarder mes données</button>
        <label className="block cursor-pointer underline">Restaurer une sauvegarde
          <input type="file" accept=".json" className="sr-only" onChange={(e) => {
            const f = e.target.files[0]; e.target.value = ''
            if (f) faire(() => restaurer(f), 'Restauration terminée ✦')
          }} />
        </label>
        {message && <p role="status">{message}</p>}
      </section>
    </div>
  )
}
