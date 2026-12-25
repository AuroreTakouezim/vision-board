import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { ok } from './outils.js'
import { dire, plusJours, periode, joursEntre, useAujourdhui } from './dates.js'
import { Ajout, Supprimer, Texte, champ, bouton } from './Elements.jsx'

export default function Menu() {
  const auj = useAujourdhui()
  const [decalage, setDecalage] = useState(0) // 0 = cette semaine
  const [d, setD] = useState(null)
  const [message, setMessage] = useState('')
  const [lundi, dimanche] = periode(plusJours(auj, 7 * decalage), 'semaine')

  const charger = useCallback(async () => {
    try {
      const [recettes, menus, courses] = await Promise.all([
        ok(supabase.from('recettes').select('*').order('nom')),
        ok(supabase.from('menus').select('*').gte('jour', lundi).lte('jour', dimanche)),
        ok(supabase.from('courses').select('*').eq('semaine', lundi).order('nom')),
      ])
      setD({ recettes, menus, courses })
    } catch (e) { setMessage(e.message) }
  }, [lundi, dimanche])
  useEffect(() => { charger() }, [charger])

  async function faire(requete) {
    try { setMessage(''); await ok(requete); await charger(); return true }
    catch (e) { setMessage('Échec : ' + e.message); return false }
  }

  if (!d) return <p className="mt-4">{message || 'Chargement…'}</p>

  const choisir = (jour, plat) => faire(plat
    ? supabase.from('menus').upsert({ jour, plat })
    : supabase.from('menus').delete().eq('jour', jour))

  const ajouterCourses = (noms) => faire(supabase.from('courses').upsert(
    noms.map((nom) => ({ semaine: lundi, nom })), { onConflict: 'semaine,nom', ignoreDuplicates: true }))

  // Les ingrédients des recettes choisies cette semaine
  async function depuisMenu() {
    const noms = d.menus.flatMap((m) =>
      d.recettes.find((r) => r.nom.toLowerCase() === m.plat.toLowerCase())?.ingredients.split('\n') ?? [])
    const uniques = [...new Set(noms.map((n) => n.trim().toLowerCase()).filter(Boolean))]
    if (!uniques.length) return setMessage('Ajoute des ingrédients aux recettes choisies cette semaine.')
    if (await ajouterCourses(uniques)) setMessage('Liste complétée ✦')
  }

  return (
    <div className="mt-6 space-y-8 text-left">
      <div className="flex items-center justify-between">
        <button onClick={() => setDecalage(decalage - 1)} aria-label="Semaine précédente" className="px-4 py-2 text-2xl">‹</button>
        <p className="font-titre text-2xl italic">Semaine du {dire(lundi, { day: 'numeric', month: 'long' })}</p>
        <button onClick={() => setDecalage(decalage + 1)} aria-label="Semaine suivante" className="px-4 py-2 text-2xl">›</button>
      </div>
      {message && <p role="status" className="text-center">{message}</p>}

      <datalist id="recettes">{d.recettes.map((r) => <option key={r.id} value={r.nom} />)}</datalist>
      <section className="space-y-2">
        {joursEntre(lundi, dimanche).map((j) => {
          const plat = d.menus.find((m) => m.jour === j)?.plat ?? ''
          return (
            <label key={j} className={`block rounded-3xl border p-3 ${j === auj ? 'border-prune bg-poudre' : 'border-or/50'}`}>
              <span className="font-titre text-xl italic">{dire(j, { weekday: 'long', day: 'numeric' })}</span>
              <input key={j + plat} list="recettes" defaultValue={plat} placeholder="Quel plat ?" className={champ}
                onBlur={(e) => { const v = e.target.value.trim(); if (v !== plat) choisir(j, v) }} />
            </label>
          )
        })}
      </section>

      <section className="rounded-t-[4rem] rounded-b-3xl border border-or bg-poudre p-4">
        <h3 className="text-center font-titre text-3xl italic">Liste de courses</h3>
        <div className="my-3 text-center"><button onClick={depuisMenu} className={bouton}>Ajouter les ingrédients du menu</button></div>
        {d.courses.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 py-1">
            <label className="flex flex-1 items-center gap-3 py-2">
              <input type="checkbox" checked={c.fait} className="size-6 shrink-0 accent-prune"
                onChange={() => faire(supabase.from('courses').update({ fait: !c.fait }).eq('id', c.id))} />
              <span className={c.fait ? 'line-through opacity-60' : ''}>{c.nom}</span>
            </label>
            <Supprimer nom={c.nom} action={() => faire(supabase.from('courses').delete().eq('id', c.id))} />
          </div>
        ))}
        <Ajout texte="Autre article" action={(nom) => ajouterCourses([nom.toLowerCase()])} />
      </section>

      <section>
        <h3 className="font-titre text-3xl italic">Mes recettes</h3>
        {d.recettes.map((r) => (
          <details key={r.id} className="border-b border-or/40 py-3">
            <summary className="cursor-pointer font-bold">{r.nom}</summary>
            <div className="mt-2 space-y-2">
              <Texte valeur={r.nom} nom="Nom de la recette" enregistrer={(nom) => faire(supabase.from('recettes').update({ nom }).eq('id', r.id))} />
              <textarea rows="5" defaultValue={r.ingredients} aria-label="Ingrédients" placeholder="Un ingrédient par ligne"
                className={champ.replace('rounded-full', 'rounded-3xl')}
                onBlur={(e) => e.target.value !== r.ingredients && faire(supabase.from('recettes').update({ ingredients: e.target.value }).eq('id', r.id))} />
              <Supprimer nom={r.nom} action={() => faire(supabase.from('recettes').delete().eq('id', r.id))} />
            </div>
          </details>
        ))}
        <Ajout texte="Nouvelle recette" action={(nom) => faire(supabase.from('recettes').insert({ nom }))} />
      </section>
    </div>
  )
}
