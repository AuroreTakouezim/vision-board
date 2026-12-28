import { useEffect, useRef, useState } from 'react'
import Photos from './Photos.jsx'
import Celebration from './Celebration.jsx'
import ChoixJours from './ChoixJours.jsx'
import { supabase } from './supabase.js'
import { ok, aujourdhui } from './outils.js'
import { periode, joursEntre, dire } from './dates.js'
import { prevue } from './jours.js'
import { Supprimer, Ajout, Texte, champ, bouton } from './Elements.jsx'

const trier = (liste) => [...liste].sort((a, b) => a.position - b.position)
const suivante = (liste) => Math.max(-1, ...liste.map((x) => x.position)) + 1

// Texte sur plusieurs lignes : on le lit toujours en entier
function Long({ valeur, nom, enregistrer }) {
  const ajuster = (el) => { if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px' } }
  return (
    <textarea key={valeur} ref={ajuster} rows="1" defaultValue={valeur} aria-label={nom} onInput={(e) => ajuster(e.target)}
      className="w-full resize-none overflow-hidden rounded-xl bg-transparent px-1 py-1 text-base focus:bg-poudre"
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur() } }}
      onBlur={(e) => {
        const v = e.target.value.trim()
        if (v && v !== valeur) enregistrer(v)
        else e.target.value = valeur
      }} />
  )
}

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

export default function Objectif({ objectif: o, autres, faire, retour }) {
  const etapes = trier(o.etapes)
  const habitudes = trier(o.habitudes)
  const faites = etapes.filter((e) => e.faite_le).length
  const pourcent = etapes.length ? Math.round((100 * faites) / etapes.length) : 0
  const sections = [...new Set([...etapes, ...habitudes].map((x) => x.section ?? ''))].sort((a, b) => !a - !b || a.localeCompare(b, 'fr'))
  const nommees = sections.filter(Boolean)

  const [bravo, setBravo] = useState(false)
  const avant = useRef(pourcent)
  useEffect(() => {
    if (pourcent === 100 && avant.current < 100) setBravo(true)
    avant.current = pourcent
  }, [pourcent])
  const [disposition, forme] = styles[o.position % styles.length]

  // Les coches du mois et de la semaine, pour le suivi de chaque habitude
  const auj = aujourdhui()
  const semaine = joursEntre(...periode(auj, 'semaine'))
  const [debutMois] = periode(auj, 'mois')
  const [coches, setCoches] = useState([])
  const ids = o.habitudes.map((h) => h.id).join()
  useEffect(() => {
    if (!ids) return
    const depuis = semaine[0] < debutMois ? semaine[0] : debutMois
    ok(supabase.from('coches').select('*').in('habitude_id', ids.split(',')).gte('jour', depuis)).then(setCoches, () => {})
  }, [ids, debutMois, semaine[0]])

  const modifier = (table, id, valeurs) => faire(() => ok(supabase.from(table).update(valeurs).eq('id', id)))
  const supprimer = (table, id) => faire(() => ok(supabase.from(table).delete().eq('id', id)))
  const ajouter = (table, liste, titre, section) =>
    faire(() => ok(supabase.from(table).insert({ objectif_id: o.id, titre, section, position: suivante(liste) })))

  async function supprimerObjectif() {
    const reussi = await faire(async () => {
      await ok(supabase.from('objectifs').delete().eq('id', o.id))
      if (o.photos.length) await ok(supabase.storage.from('photos').remove(o.photos.map((p) => p.chemin)))
    })
    if (reussi) retour()
  }

  // Les réglages secondaires, repliés pour laisser la place au texte
  const options = (table, x) => (
    <details className="text-sm">
      <summary className="cursor-pointer py-2 underline">Options</summary>
      <div className="space-y-2 rounded-2xl bg-poudre p-3">
        {table === 'habitudes'
          ? <ChoixJours jours={x.jours} nom={x.titre} changer={(jours) => modifier(table, x.id, { jours })} />
          : <label className="block">Échéance <input type="date" defaultValue={x.echeance ?? ''} className="rounded-full bg-white px-3 py-1"
              onChange={(e) => modifier(table, x.id, { echeance: e.target.value || null })} /></label>}
        <label className="block">Sous-section
          <Texte valeur={x.section ?? ''} nom="Sous-section" enregistrer={(section) => modifier(table, x.id, { section })} />
        </label>
        {x.section && <button className="underline" onClick={() => modifier(table, x.id, { section: '' })}>Retirer de la sous-section</button>}
        {autres.length > 0 && (
          <label className="block">Déplacer vers un autre objectif
            <select value="" className={champ} onChange={(e) => modifier(table, x.id, { objectif_id: e.target.value })}>
              <option value="" disabled>Choisir…</option>
              {autres.map((a) => <option key={a.id} value={a.id}>{a.titre}</option>)}
            </select>
          </label>
        )}
        <Supprimer nom={x.titre} action={() => supprimer(table, x.id)} />
      </div>
    </details>
  )

  const chiffres = [
    [`${faites}/${etapes.length}`, 'étapes faites'],
    [habitudes.length, 'habitudes'],
    [coches.filter((c) => c.jour >= debutMois).length, 'coches ce mois'],
  ]
  const echeance = etapes.filter((e) => !e.faite_le && e.echeance).sort((a, b) => a.echeance.localeCompare(b.echeance))[0]

  return (
    <div className="entree text-left">
      {bravo && <Celebration titre={o.titre} fermer={() => setBravo(false)} />}
      <button onClick={retour} className="py-2 underline">← Tous les objectifs</button>
      <div className="mt-2 grid items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <div className="space-y-4">
          <Texte valeur={o.titre} nom="Titre de l’objectif" enregistrer={(titre) => modifier('objectifs', o.id, { titre })}
            className="w-full bg-transparent font-titre text-4xl italic" />
          <Texte valeur={o.sous_titre} nom="Sous-titre" enregistrer={(sous_titre) => modifier('objectifs', o.id, { sous_titre })}
            className="w-full bg-transparent" />
          <div className={disposition}>
            {o.images.map((src) => <img key={src} src={src} alt="" className={`object-cover ${forme}`} />)}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {chiffres.map(([n, nom]) => (
              <p key={nom} className="rounded-2xl border border-or bg-white p-2"><b className="block font-titre text-3xl">{n}</b><span className="text-xs">{nom}</span></p>
            ))}
          </div>
          <div className="h-3 rounded-full bg-poudre"><div className="h-3 rounded-full bg-or transition-all duration-700" style={{ width: pourcent + '%' }} /></div>
          {pourcent === 100 && <p className="text-center font-titre text-2xl italic">✦ Objectif accompli ✦</p>}
          {echeance && <p className="text-sm">Prochaine échéance : <b>{dire(echeance.echeance, { day: 'numeric', month: 'long' })}</b>, {echeance.titre}</p>}
          <Photos objectif={o} faire={faire} />
        </div>

        <div className="space-y-4">
          {sections.map((section) => {
            const et = etapes.filter((e) => (e.section ?? '') === section)
            const hab = habitudes.filter((h) => (h.section ?? '') === section)
            return (
              <section key={section} className="rounded-3xl border border-or/60 bg-white p-4">
                {nommees.length > 0 && (
                  <h3 className="flex justify-between border-b border-or pb-2 font-titre text-3xl italic">
                    <span>{section || 'Le reste'}</span>
                    {et.length > 0 && <span className="text-xl">{et.filter((e) => e.faite_le).length}/{et.length}</span>}
                  </h3>
                )}
                {et.length > 0 && <h4 className="mt-3 text-xs font-bold uppercase tracking-widest">Étapes</h4>}
                {et.map((e) => (
                  <div key={e.id} className="flex gap-3 border-b border-or/30 py-2">
                    <input type="checkbox" checked={!!e.faite_le} aria-label={`Fait : ${e.titre}`} className="mt-1 size-6 shrink-0 accent-prune"
                      onChange={() => modifier('etapes', e.id, { faite_le: e.faite_le ? null : aujourdhui() })} />
                    <div className="min-w-0 flex-1">
                      <Long valeur={e.titre} nom="Étape" enregistrer={(titre) => modifier('etapes', e.id, { titre })} />
                      <p className="px-1 text-xs opacity-70">
                        {e.faite_le ? 'Faite le ' + dire(e.faite_le, { day: 'numeric', month: 'short' })
                          : e.echeance ? 'Avant le ' + dire(e.echeance, { day: 'numeric', month: 'short' }) : 'Sans échéance'}
                      </p>
                      {options('etapes', e)}
                    </div>
                  </div>
                ))}
                {hab.length > 0 && <h4 className="mt-3 text-xs font-bold uppercase tracking-widest">Habitudes</h4>}
                {hab.map((h) => (
                  <div key={h.id} className="border-b border-or/30 py-2">
                    <Long valeur={h.titre} nom="Habitude" enregistrer={(titre) => modifier('habitudes', h.id, { titre })} />
                    <div className="flex gap-1 px-1" aria-label="Cette semaine">
                      {semaine.map((j) => {
                        const faite = coches.some((c) => c.habitude_id === h.id && c.jour === j)
                        return (
                          <span key={j} title={dire(j, { weekday: 'long' }) + (faite ? ' : fait' : '')}
                            className={`flex size-7 items-center justify-center rounded-full border text-xs ${faite ? 'border-or bg-or text-white' : prevue(h, j) ? 'border-or' : 'border-transparent opacity-30'}`}>
                            {dire(j, { weekday: 'narrow' })}
                          </span>
                        )
                      })}
                    </div>
                    {options('habitudes', h)}
                  </div>
                ))}
                <Ajout texte="Nouvelle étape" action={(t) => ajouter('etapes', etapes, t, section)} />
                <Ajout texte="Nouvelle habitude" action={(t) => ajouter('habitudes', habitudes, t, section)} />
              </section>
            )
          })}
          {sections.length === 0 && (
            <section className="rounded-3xl border border-or/60 bg-white p-4">
              <Ajout texte="Nouvelle étape" action={(t) => ajouter('etapes', etapes, t, '')} />
              <Ajout texte="Nouvelle habitude" action={(t) => ajouter('habitudes', habitudes, t, '')} />
            </section>
          )}
          <NouvelleSection etapes={etapes} habitudes={habitudes} faire={faire} />
          {o.cle === 'epargne' && (
            <section className="space-y-2">
              <h3 className="font-titre text-2xl">Montants (€)</h3>
              {[['montant_actuel', 'Déjà de côté au départ'], ['montant_cible', 'Objectif à atteindre']].map(([col, nom]) => (
                <label key={col} className="block">{nom}
                  <input type="number" inputMode="decimal" min="0" className={champ} defaultValue={o[col] ?? ''}
                    onBlur={(e) => modifier('objectifs', o.id, { [col]: e.target.value === '' ? null : Number(e.target.value) })} />
                </label>
              ))}
            </section>
          )}
          <div className="text-center"><Supprimer nom={o.titre} action={supprimerObjectif} /></div>
        </div>
      </div>
    </div>
  )
}

// Crée une sous-section et y range plusieurs éléments d'un coup
function NouvelleSection({ etapes, habitudes, faire }) {
  const [nom, setNom] = useState('')
  const [choix, setChoix] = useState([])
  const libres = [...etapes.map((x) => ['etapes', x]), ...habitudes.map((x) => ['habitudes', x])].filter(([, x]) => !x.section)
  if (!libres.length) return null

  async function creer(e) {
    e.preventDefault()
    if (!nom.trim() || !choix.length) return
    const reussi = await faire(async () => {
      for (const table of ['etapes', 'habitudes']) {
        const ids = libres.filter(([t, x]) => t === table && choix.includes(x.id)).map(([, x]) => x.id)
        if (ids.length) await ok(supabase.from(table).update({ section: nom.trim() }).in('id', ids))
      }
    })
    if (reussi) { setNom(''); setChoix([]) }
  }

  return (
    <details className="rounded-3xl border border-or bg-poudre p-4">
      <summary className="cursor-pointer text-center font-titre text-2xl italic">Créer une sous-section</summary>
      <form onSubmit={creer} className="mt-3 space-y-2">
        <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom de la sous-section" aria-label="Nom de la sous-section" className={champ} />
        {libres.map(([table, x]) => (
          <label key={x.id} className="flex items-start gap-3 py-1">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-prune" checked={choix.includes(x.id)}
              onChange={() => setChoix(choix.includes(x.id) ? choix.filter((i) => i !== x.id) : [...choix, x.id])} />
            <span>{x.titre} <span className="text-xs opacity-60">{table === 'etapes' ? 'étape' : 'habitude'}</span></span>
          </label>
        ))}
        <button disabled={!nom.trim() || !choix.length} className={`${bouton} w-full disabled:opacity-40`}>Ranger dans cette sous-section</button>
      </form>
    </details>
  )
}
