import { useEffect, useState } from 'react'
import { prevue } from './jours.js'
import { supabase } from './supabase.js'
import { ok } from './outils.js'
import { dire, plusMois, periode, joursEntre, useAujourdhui } from './dates.js'
import { champ, bouton } from './Elements.jsx'
import { Anneau, Colonnes } from './Graphiques.jsx'

export default function TableauDeBord() {
  const auj = useAujourdhui()
  const [decalage, setDecalage] = useState(0) // 0 = mois en cours
  const [d, setD] = useState(null)
  const [message, setMessage] = useState('')
  const mois = plusMois(auj, decalage)
  const [debut, fin] = periode(mois, 'mois')

  useEffect(() => {
    let actif = true
    setD(null)
    const entre = (table, col) => ok(supabase.from(table).select('*').gte(col, debut).lte(col, fin))
    Promise.all([
      ok(supabase.from('objectifs').select('*, etapes(*), habitudes(*)').order('position')),
      entre('coches', 'jour'), entre('taches', 'jour'), entre('journees', 'jour'),
      ok(supabase.from('bilans').select('*').eq('mois', debut)),
    ]).then(([objectifs, coches, taches, energie, bilans]) => actif && setD({ objectifs, coches, taches, energie, bilan: bilans[0] }),
      (e) => setMessage(e.message))
    return () => { actif = false }
  }, [debut, fin])

  async function enregistrer(e) {
    e.preventDefault()
    const champs = Object.fromEntries(new FormData(e.target))
    try { await ok(supabase.from('bilans').upsert({ mois: debut, ...champs })); setMessage('Bilan enregistré ✦') }
    catch (erreur) { setMessage('Échec : ' + erreur.message) }
  }

  if (!d) return <p className="mt-4">{message || 'Chargement…'}</p>

  const etapes = d.objectifs.flatMap((o) => o.etapes)
  const reussies = etapes.filter((e) => e.faite_le >= debut && e.faite_le <= fin)
  const passes = joursEntre(debut, fin < auj ? fin : auj) // jours déjà passés
  const jours = passes.length
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0)
  const habitudes = d.objectifs.flatMap((o) => o.habitudes)
    .map((h) => ({ ...h,
      prevus: passes.filter((j) => prevue(h, j)).length,
      fois: d.coches.filter((c) => c.habitude_id === h.id && prevue(h, c.jour)).length }))
  const faites = d.taches.filter((t) => t.faite_le).length

  return (
    <div className="mt-6 space-y-6 text-left">
      <section className="rounded-3xl bg-white p-4">
        <Anneau taille={150} texte="Mon année" pourcent={pct(etapes.filter((e) => e.faite_le).length, etapes.length)} />
        <div className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-5">
          {d.objectifs.map((o) => <Anneau key={o.id} texte={o.titre} pourcent={pct(o.etapes.filter((e) => e.faite_le).length, o.etapes.length)} />)}
        </div>
      </section>
      <div className="flex items-center justify-between">
        <button onClick={() => setDecalage(decalage - 1)} aria-label="Mois précédent" className="px-4 text-2xl">‹</button>
        <h3 className="font-titre text-2xl italic">Bilan · {dire(mois, { month: 'long', year: 'numeric' })}</h3>
        <button onClick={() => setDecalage(decalage + 1)} disabled={decalage === 0} aria-label="Mois suivant" className="px-4 text-2xl disabled:opacity-20">›</button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Anneau texte="Tâches faites" pourcent={pct(faites, d.taches.length)} />
        <Anneau texte="Habitudes tenues" pourcent={pct(habitudes.reduce((s, h) => s + h.fois, 0), habitudes.reduce((s, h) => s + h.prevus, 0))} />
        <figure className="text-center"><p className="flex h-20 items-center justify-center font-titre text-5xl">{reussies.length}</p>
          <figcaption className="text-sm">Étapes réussies</figcaption></figure>
      </div>
      {jours === 0 ? <p>Rien à afficher pour ce mois.</p> : (
        <>
          <Colonnes titre="Habitudes par jour" valeurs={passes.map((jour) => ({ jour, n: d.coches.filter((c) => c.jour === jour).length }))} />
          <Colonnes titre="Mon énergie" max={5} valeurs={passes.map((jour) => ({ jour, n: d.energie.find((e) => e.jour === jour)?.energie ?? 0 }))} />
          <section className="rounded-3xl bg-white p-4">
            <h4 className="font-titre text-2xl italic">Habitude par habitude</h4>
            <p className="text-xs">Seuls les jours prévus comptent. Doré : au moins la moitié. Prune : à améliorer.</p>
            {[...habitudes].sort((a, b) => pct(b.fois, b.prevus) - pct(a.fois, a.prevus)).map((h) => (
              <div key={h.id} className="mt-2 text-sm">
                <p className="flex justify-between"><span>{h.titre}</span><span>{h.fois}/{h.prevus}</span></p>
                <div className="h-2 rounded-full bg-poudre">
                  <div className={`h-2 rounded-full ${h.fois / h.prevus >= 0.5 ? 'bg-or' : 'bg-prune'}`} style={{ width: pct(h.fois, h.prevus) + '%' }} />
                </div>
              </div>
            ))}
          </section>
        </>
      )}
      <form key={debut} onSubmit={enregistrer} className="space-y-3">
        {[['reussites', 'Ce dont je suis fière'], ['ameliorations', 'Ce que je veux améliorer']].map(([nom, titre]) => (
          <label key={nom} className="block">{titre}
            <textarea name={nom} rows="4" defaultValue={d.bilan?.[nom] ?? ''} className={champ.replace('rounded-full', 'rounded-3xl')} />
          </label>
        ))}
        <button className={bouton}>Enregistrer le bilan</button>
        {message && <p role="status">{message}</p>}
      </form>
    </div>
  )
}
