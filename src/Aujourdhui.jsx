import { useCallback, useEffect, useState } from 'react'
import { prevue } from './jours.js'
import { supabase } from './supabase.js'
import { ok } from './outils.js'
import { dire, plusJours, plusMois, periode, joursEntre, useAujourdhui } from './dates.js'
import { Supprimer, Ajout, Texte, bouton } from './Elements.jsx'

export default function Aujourdhui() {
  const auj = useAujourdhui()
  const [choix, setChoix] = useState(null) // null = suit la date du jour
  const [vue, setVue] = useState('jour')
  const [d, setD] = useState(null)
  const [message, setMessage] = useState('')
  const jour = choix ?? auj
  const [debut, fin] = periode(jour, vue)
  const aller = (j) => setChoix(j === auj ? null : j)

  const charger = useCallback(async () => {
    try {
      const entre = (table, col) => ok(supabase.from(table).select('*').gte(col, debut).lte(col, fin))
      const [taches, coches, echeances, energie, habitudes] = await Promise.all([
        entre('taches', 'jour'), entre('coches', 'jour'), entre('etapes', 'echeance'), entre('journees', 'jour'),
        ok(supabase.from('habitudes').select('*, objectifs(titre, position)').order('position')),
      ])
      habitudes.sort((a, b) => a.objectifs.position - b.objectifs.position)
      setD({ taches: taches.sort((a, b) => a.position - b.position), coches, echeances, energie, habitudes })
    } catch (e) { setMessage(e.message) }
  }, [debut, fin])
  useEffect(() => { charger() }, [charger])

  async function faire(requete) {
    try { setMessage(''); await ok(requete); await charger(); return true }
    catch (e) { setMessage('Échec : ' + e.message); return false }
  }

  const deplacer = (n) => aller(vue === 'mois' ? plusMois(jour, n) : plusJours(jour, vue === 'semaine' ? 7 * n : n))

  return (
    <div className="mt-6 space-y-6 text-left">
      <div className="flex justify-center gap-2">
        {['jour', 'semaine', 'mois'].map((v) => (
          <button key={v} onClick={() => setVue(v)} aria-pressed={v === vue}
            className={`rounded-full border border-or px-4 py-2 ${v === vue ? 'bg-prune text-nacre' : ''}`}>{v}</button>
        ))}
      </div>
      <div className="flex items-center justify-between">
        <button onClick={() => deplacer(-1)} aria-label="Précédent" className="px-4 py-2 text-2xl">‹</button>
        <div className="text-center">
          <p className="font-titre text-2xl italic">
            {vue === 'mois' ? dire(jour, { month: 'long', year: 'numeric' })
              : vue === 'semaine' ? 'Semaine du ' + dire(debut, { day: 'numeric', month: 'long' })
              : dire(jour, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          {choix && <button onClick={() => setChoix(null)} className="text-sm underline">Revenir à aujourd’hui</button>}
        </div>
        <button onClick={() => deplacer(1)} aria-label="Suivant" className="px-4 py-2 text-2xl">›</button>
      </div>
      {jour !== auj && <p className="rounded-full bg-poudre p-2 text-center text-sm">Tu regardes un autre jour qu’aujourd’hui ({dire(auj, { day: 'numeric', month: 'long', year: 'numeric' })}).</p>}
      {message && <p role="alert">{message}</p>}
      {!d ? <p>Chargement…</p> : vue === 'jour' ? <Jour {...{ d, jour, auj, faire }} /> : (
        <div className={vue === 'mois' ? 'grid grid-cols-7 gap-1' : 'space-y-2'}>
          {vue === 'mois' && [...'LMMJVSD'].map((l, i) => <b key={i} className="text-center">{l}</b>)}
          {vue === 'mois' && Array.from({ length: (new Date(debut + 'T12:00').getDay() + 6) % 7 }, (_, i) => <span key={i} />)}
          {joursEntre(debut, fin).map((j) => {
            const taches = d.taches.filter((t) => t.jour === j)
            const resume = `${taches.filter((t) => t.faite_le).length}/${taches.length} tâches · ${d.coches.filter((c) => c.jour === j).length} habitudes`
            const echeance = d.echeances.some((e) => e.echeance === j)
            return (
              <button key={j} onClick={() => { aller(j); setVue('jour') }} aria-label={`${dire(j, { dateStyle: 'full' })} : ${resume}`}
                className={`rounded-2xl border p-2 ${j === auj ? 'border-prune bg-poudre font-bold' : 'border-or/40'} ${vue === 'semaine' ? 'flex w-full justify-between' : ''}`}>
                <span>{vue === 'mois' ? Number(j.slice(8)) : dire(j, { weekday: 'short', day: 'numeric' })}</span>
                {vue === 'semaine' ? <span>{resume}{echeance && ' · ◆ échéance'}</span>
                  : <span className="block h-4 text-xs text-or">{taches.length > 0 && '●'}{echeance && '◆'}</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Jour({ d, jour, auj, faire }) {
  const [retard, setRetard] = useState([]) // tâches passées non faites
  useEffect(() => {
    if (jour !== auj) return setRetard([])
    ok(supabase.from('taches').select('*').lt('jour', auj).is('faite_le', null).order('jour')).then(setRetard, () => {})
  }, [d, jour, auj])

  const table = () => supabase.from('taches')
  const reporter = (t, vers) => faire(table().update({ jour: vers, nb_reports: t.nb_reports + 1 }).eq('id', t.id))
  const energie = d.energie[0]?.energie
  const long = (j) => dire(j, { weekday: 'long', day: 'numeric', month: 'long' })

  const ligne = (t, ancienne) => (
    <div key={t.id} className="border-b border-or/40 py-3">
      <div className="flex items-center gap-3">
        <input type="checkbox" checked={!!t.faite_le} aria-label={`Fait : ${t.titre}`} className="size-6 shrink-0 accent-prune"
          onChange={() => faire(table().update({ faite_le: t.faite_le ? null : auj }).eq('id', t.id))} />
        <Texte valeur={t.titre} nom="Tâche" enregistrer={(titre) => faire(table().update({ titre }).eq('id', t.id))} />
      </div>
      <div className="flex flex-wrap items-center gap-3 pl-9 text-sm">
        {ancienne && <span>prévue le {dire(t.jour, { day: 'numeric', month: 'short' })}</span>}
        {!t.faite_le && jour > auj && <button className="py-2 underline" onClick={() => reporter(t, auj)}>Ramener à aujourd’hui</button>}
        {!t.faite_le && <button className="py-2 underline" onClick={() => reporter(t, ancienne ? auj : plusJours(jour, 1))}>
          {ancienne ? 'Reporter à aujourd’hui' : 'Reporter au ' + long(plusJours(jour, 1))}</button>}
        <Supprimer nom={t.titre} action={() => faire(table().delete().eq('id', t.id))} />
      </div>
    </div>
  )

  return (
    <>
      {retard.length > 0 && <section><h3 className="font-titre text-2xl">En attente</h3>{retard.map((t) => ligne(t, true))}</section>}
      <section>
        <h3 className="font-titre text-2xl">Tâches</h3>
        {d.taches.map((t) => ligne(t))}
        <Ajout texte="Nouvelle tâche" action={(titre) => faire(table().insert({ titre, jour, position: d.taches.length }))} />
      </section>
      {d.echeances.length > 0 && (
        <section><h3 className="font-titre text-2xl">Échéances</h3>
          {d.echeances.map((e) => <p key={e.id}>{e.faite_le ? '✓' : '◆'} {e.titre}</p>)}
        </section>
      )}
      <section>
        <h3 className="font-titre text-2xl">Habitudes</h3>
        {d.habitudes.filter((h) => prevue(h, jour)).map((h) => {
          const faite = d.coches.some((c) => c.habitude_id === h.id)
          return (
            <label key={h.id} className="flex items-center gap-3 py-2">
              <input type="checkbox" checked={faite} disabled={jour > auj} className="size-6 shrink-0 accent-prune"
                onChange={() => faire(faite
                  ? supabase.from('coches').delete().eq('habitude_id', h.id).eq('jour', jour)
                  : supabase.from('coches').insert({ habitude_id: h.id, jour }))} />
              <span className={faite ? 'line-through opacity-60' : ''}>{h.titre}</span>
              <span className="ml-auto text-xs">{h.objectifs.titre}</span>
            </label>
          )
        })}
      </section>
      <section>
        <h3 className="font-titre text-2xl">Énergie</h3>
        <div className="flex gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} disabled={jour > auj} aria-label={`Énergie ${n} sur 5`} aria-pressed={n === energie}
              onClick={() => faire(supabase.from('journees').upsert({ jour, energie: n }))}
              className={n <= energie ? `${bouton} size-11 px-0` : 'size-11 rounded-full border border-or bg-white'}>{n}</button>
          ))}
        </div>
      </section>
    </>
  )
}
