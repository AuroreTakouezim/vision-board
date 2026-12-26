import { useEffect, useRef, useState } from 'react'
import ChoixJours from './ChoixJours.jsx'
import Photos from './Photos.jsx'
import Celebration from './Celebration.jsx'
import { supabase } from './supabase.js'
import { ok, aujourdhui } from './outils.js'
import { Supprimer, Ajout, Texte, champ } from './Elements.jsx'

const trier = (liste) => [...liste].sort((a, b) => a.position - b.position)
const suivante = (liste) => Math.max(-1, ...liste.map((x) => x.position)) + 1

// Neuf compositions de photos : [disposition, forme des images]
const styles = [
  ['flex justify-center gap-3', 'h-72 w-52 rounded-t-full'],
  ['block', 'h-80 w-full rounded-3xl'],
  ['flex justify-center', 'size-64 rounded-full border-4 border-or'],
  ['grid grid-cols-2 gap-2', 'h-64 w-full even:mt-10 rounded-2xl'],
  ['block', 'h-96 w-full rounded-t-full'],
  ['grid grid-cols-6 gap-2', 'w-full object-cover h-44 col-span-2 first:col-span-6 first:h-72 rounded-2xl'],
  ['flex justify-center gap-4', 'h-64 w-36 rounded-full'],
  ['flex justify-center', 'h-80 w-64 border-8 border-white shadow-xl -rotate-3'],
  ['block', 'h-72 w-full rounded-b-full'],
]

export default function Objectif({ objectif: o, faire, retour }) {
  const etapes = trier(o.etapes)
  const faites = etapes.filter((e) => e.faite_le).length
  const pourcent = etapes.length ? Math.round((100 * faites) / etapes.length) : 0

  const [bravo, setBravo] = useState(false)
  const avant = useRef(pourcent)
  useEffect(() => {
    if (pourcent === 100 && avant.current < 100) setBravo(true) // vient d'être terminé
    avant.current = pourcent
  }, [pourcent])
  const [disposition, forme] = styles[o.position % styles.length]

  const modifier = (table, id, valeurs) => faire(() => ok(supabase.from(table).update(valeurs).eq('id', id)))
  const supprimer = (table, id) => faire(() => ok(supabase.from(table).delete().eq('id', id)))
  const ajouter = (table, liste, titre) =>
    faire(() => ok(supabase.from(table).insert({ objectif_id: o.id, titre, position: suivante(liste) })))

  async function supprimerObjectif() {
    const reussi = await faire(async () => {
      await ok(supabase.from('objectifs').delete().eq('id', o.id))
      if (o.photos.length) await ok(supabase.storage.from('photos').remove(o.photos.map((p) => p.chemin)))
    })
    if (reussi) retour()
  }

  return (
    <div className="entree space-y-6 text-left">
      {bravo && <Celebration titre={o.titre} fermer={() => setBravo(false)} />}
      <button onClick={retour} className="py-2 underline">← Tous les objectifs</button>
      <div className={disposition}>
        {o.images.map((src) => <img key={src} src={src} alt="" className={`object-cover ${forme}`} />)}
      </div>
      <Photos objectif={o} faire={faire} />
      <Texte valeur={o.titre} nom="Titre de l’objectif" enregistrer={(titre) => modifier('objectifs', o.id, { titre })}
        className="w-full bg-transparent text-center font-titre text-4xl italic" />
      <Texte valeur={o.sous_titre} nom="Sous-titre" enregistrer={(sous_titre) => modifier('objectifs', o.id, { sous_titre })}
        className="w-full bg-transparent text-center" />

      <section>
        <h3 className="font-titre text-2xl">Étapes · {pourcent} %</h3>
        {/* une perle par étape */}
        <div className="my-2 flex flex-wrap gap-1" aria-hidden="true">
          {etapes.map((e, i) => (
            <span key={e.id} className={`size-5 rounded-full border border-or transition-all duration-500 ${i < faites ? 'scale-110 bg-or' : 'bg-white'}`} />
          ))}
        </div>
        {pourcent === 100 && <p className="animate-bounce text-center font-titre text-2xl italic">✦ Objectif accompli ✦</p>}
        {etapes.map((e) => (
          <div key={e.id} className="border-b border-or/40 py-4">
            <div className="flex items-center gap-3">
            <input type="checkbox" checked={!!e.faite_le} aria-label={`Fait : ${e.titre}`} className="size-6 shrink-0 accent-prune"
              onChange={() => modifier('etapes', e.id, { faite_le: e.faite_le ? null : aujourdhui() })} />
            <div className="flex-1"><Texte valeur={e.titre} nom="Étape" enregistrer={(titre) => modifier('etapes', e.id, { titre })} /></div>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-9">
            <label className="text-sm">Échéance{' '}
              <input type="date" defaultValue={e.echeance ?? ''} className="bg-transparent"
                onChange={(ev) => modifier('etapes', e.id, { echeance: ev.target.value || null })} />
            </label>
            <Supprimer nom={e.titre} action={() => supprimer('etapes', e.id)} />
            </div>
          </div>
        ))}
        <Ajout texte="Nouvelle étape" action={(t) => ajouter('etapes', etapes, t)} />
      </section>

      <section>
        <h3 className="font-titre text-2xl">Habitudes</h3>
        {trier(o.habitudes).map((h) => (
          <div key={h.id} className="flex flex-wrap items-center gap-2 py-2">
            <div className="flex-1"><Texte valeur={h.titre} nom="Habitude" enregistrer={(titre) => modifier('habitudes', h.id, { titre })} /></div>
            <Supprimer nom={h.titre} action={() => supprimer('habitudes', h.id)} />
            <ChoixJours jours={h.jours} nom={h.titre} changer={(jours) => modifier('habitudes', h.id, { jours })} />
          </div>
        ))}
        <Ajout texte="Nouvelle habitude" action={(t) => ajouter('habitudes', o.habitudes, t)} />
      </section>

      {o.cle === 'epargne' && (
        <section className="space-y-2">
          <h3 className="font-titre text-2xl">Montants (€)</h3>
          {[['montant_actuel', 'Mis de côté'], ['montant_cible', 'Objectif']].map(([col, nom]) => (
            <label key={col} className="block">{nom}
              <input type="number" inputMode="decimal" min="0" className={champ} defaultValue={o[col] ?? ''}
                onBlur={(e) => modifier('objectifs', o.id, { [col]: e.target.value === '' ? null : Number(e.target.value) })} />
            </label>
          ))}
        </section>
      )}

      <div className="text-center"><Supprimer nom={o.titre} action={supprimerObjectif} /></div>
    </div>
  )
}
