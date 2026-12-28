import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { ok } from './outils.js'
import { dire, plusMois, periode, useAujourdhui } from './dates.js'
import { Ajout, Supprimer, champ, bouton } from './Elements.jsx'

const euros = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
const somme = (liste) => liste.reduce((s, x) => s + Math.round(x.montant * 100), 0) / 100
const lire = (texte) => Math.round(Number(String(texte).replace(',', '.').replace(/\s/g, '')) * 100) / 100

// Champ de montant : enregistre quand on le quitte
function Montant({ nom, valeur, enregistrer }) {
  return (
    <label className="block text-sm">{nom}
      <input key={valeur} inputMode="decimal" defaultValue={valeur || ''} placeholder="0" className={champ}
        onBlur={(e) => {
          const n = lire(e.target.value)
          if (n >= 0 && n !== valeur) enregistrer(n)
          else e.target.value = valeur || ''
        }} />
    </label>
  )
}

export default function Budget() {
  const auj = useAujourdhui()
  const [decalage, setDecalage] = useState(0)
  const [d, setD] = useState(null)
  const [message, setMessage] = useState('')
  const mois = plusMois(auj, decalage)
  const [debut, fin] = periode(mois, 'mois')

  const charger = useCallback(async () => {
    try {
      const [enveloppes, allocations, depenses, revenus, epargnes, objectif] = await Promise.all([
        ok(supabase.from('enveloppes').select('*').order('position')),
        ok(supabase.from('allocations').select('*').eq('mois', debut)),
        ok(supabase.from('depenses').select('*').gte('jour', debut).lte('jour', fin).order('jour', { ascending: false })),
        ok(supabase.from('revenus').select('*').eq('mois', debut)),
        ok(supabase.from('epargnes').select('*').order('mois')),
        ok(supabase.from('objectifs').select('montant_actuel, montant_cible').eq('cle', 'epargne')),
      ])
      setD({ enveloppes, allocations, depenses, revenu: revenus[0]?.montant ?? 0, epargnes, objectif: objectif[0] })
    } catch (e) { setMessage(e.message) }
  }, [debut, fin])
  useEffect(() => { charger() }, [charger])

  async function faire(requete) {
    try { setMessage(''); await ok(requete); await charger(); return true }
    catch (e) { setMessage('Échec : ' + e.message); return false }
  }

  if (!d) return <p className="mt-4">{message || 'Chargement…'}</p>

  const donne = (id) => d.allocations.find((a) => a.enveloppe_id === id)?.montant ?? 0
  const depense = (id) => somme(d.depenses.filter((x) => x.enveloppe_id === id))
  const epargneMois = d.epargnes.find((e) => e.mois === debut)?.montant ?? 0
  const aRepartir = Math.round((d.revenu - somme(d.allocations) - epargneMois) * 100) / 100
  const total = somme(d.epargnes) + (d.objectif?.montant_actuel ?? 0)
  const cible = d.objectif?.montant_cible
  const annee = debut.slice(0, 4)
  const parMois = Array.from({ length: 12 }, (_, i) =>
    d.epargnes.find((e) => e.mois === `${annee}-${String(i + 1).padStart(2, '0')}-01`)?.montant ?? 0)
  const haut = Math.max(1, ...parMois)

  const allouer = (id, montant) => faire(supabase.from('allocations').upsert({ mois: debut, enveloppe_id: id, montant }))

  async function reprendre() {
    try {
      const avant = await ok(supabase.from('allocations').select('*').eq('mois', plusMois(debut, -1)))
      if (!avant.length) return setMessage('Rien à reprendre le mois dernier.')
      await faire(supabase.from('allocations').upsert(avant.map((a) => ({ ...a, mois: debut })), { ignoreDuplicates: true }))
    } catch (e) { setMessage(e.message) }
  }

  return (
    <div className="mt-6 space-y-6 text-left">
      <div className="flex items-center justify-between">
        <button onClick={() => setDecalage(decalage - 1)} aria-label="Mois précédent" className="px-4 py-2 text-2xl">‹</button>
        <p className="font-titre text-2xl italic">{dire(mois, { month: 'long', year: 'numeric' })}</p>
        <button onClick={() => setDecalage(decalage + 1)} aria-label="Mois suivant" className="px-4 py-2 text-2xl">›</button>
      </div>
      {message && <p role="alert" className="text-center">{message}</p>}

      <section className="rounded-t-[4rem] rounded-b-3xl bg-prune p-5 text-center text-nacre">
        <p className="text-sm uppercase tracking-[0.3em]">À répartir</p>
        <p className="font-titre text-5xl">{euros(aRepartir)}</p>
        <p className="text-sm">Dépensé ce mois : {euros(somme(d.depenses))}</p>
        {aRepartir < 0 && <p className="font-bold text-or">Tu as réparti plus que tes revenus.</p>}
      </section>
      <div className="grid grid-cols-2 gap-3">
        <Montant key={'r' + debut} nom="Revenus du mois (€)" valeur={d.revenu} enregistrer={(montant) => faire(supabase.from('revenus').upsert({ mois: debut, montant }))} />
        <Montant key={'e' + debut} nom="Mis de côté ce mois (€)" valeur={epargneMois} enregistrer={(montant) => faire(supabase.from('epargnes').upsert({ mois: debut, montant }))} />
      </div>

      <section className="space-y-3">
        <h3 className="font-titre text-3xl italic">Mes enveloppes</h3>
        {d.enveloppes.length === 0 ? (
          <button className={bouton} onClick={() => faire(supabase.from('enveloppes').insert(
            ['Courses', 'Transport', 'Beauté', 'Sorties'].map((nom, position) => ({ nom, position }))))}>Créer 4 enveloppes de départ</button>
        ) : <button onClick={reprendre} className="text-sm underline">Reprendre les sommes du mois dernier</button>}
        {d.enveloppes.map((env) => {
          const reste = Math.round((donne(env.id) - depense(env.id)) * 100) / 100
          const part = donne(env.id) ? Math.min(100, (100 * depense(env.id)) / donne(env.id)) : depense(env.id) ? 100 : 0
          return (
            <details key={env.id} className="rounded-3xl border border-or bg-white p-4">
              <summary className="cursor-pointer list-none">
                <span className="flex justify-between gap-2"><b className="font-titre text-2xl italic">{env.nom}</b><b>{euros(reste)}</b></span>
                <span className="block h-2 rounded-full bg-poudre"><span className={`block h-2 rounded-full transition-all duration-700 ${reste < 0 ? 'bg-prune' : 'bg-or'}`} style={{ width: part + '%' }} /></span>
                <span className="text-xs">{euros(depense(env.id))} dépensés sur {euros(donne(env.id))}{reste < 0 && ' · dépassée'}</span>
              </summary>
              <div className="mt-3 space-y-3">
                <Montant key={debut} nom="Somme du mois (€)" valeur={donne(env.id)} enregistrer={(n) => allouer(env.id, n)} />
                <Depense key={'d' + debut} jour={decalage === 0 ? auj : debut} min={debut} max={fin}
                  ajouter={(x) => faire(supabase.from('depenses').insert({ ...x, enveloppe_id: env.id }))} />
                {d.enveloppes.length > 1 && <Transfert autres={d.enveloppes.filter((x) => x.id !== env.id)} disponible={Math.min(reste, donne(env.id))}
                  transferer={(vers, n) => faire(supabase.from('allocations').upsert([
                    { mois: debut, enveloppe_id: env.id, montant: Math.round((donne(env.id) - n) * 100) / 100 },
                    { mois: debut, enveloppe_id: vers, montant: Math.round((donne(vers) + n) * 100) / 100 }]))} />}
                {d.depenses.filter((x) => x.enveloppe_id === env.id).map((x) => (
                  <div key={x.id} className="flex flex-wrap items-center gap-2 border-t border-or/40 py-1 text-sm">
                    <span className="flex-1">{dire(x.jour, { day: 'numeric', month: 'short' })} · {x.note || 'Dépense'}</span>
                    <b>{euros(x.montant)}</b>
                    <Supprimer nom={x.note || euros(x.montant)} action={() => faire(supabase.from('depenses').delete().eq('id', x.id))} />
                  </div>
                ))}
                <Supprimer nom={`${env.nom} et tout son historique`} action={() => faire(supabase.from('enveloppes').delete().eq('id', env.id))} />
              </div>
            </details>
          )
        })}
        <Ajout texte="Nouvelle enveloppe" action={(nom) => faire(supabase.from('enveloppes').insert({ nom, position: Math.max(-1, ...d.enveloppes.map((x) => x.position)) + 1 }))} />
      </section>

      <section className="rounded-3xl bg-white p-4">
        <h3 className="font-titre text-3xl italic">Mon épargne</h3>
        <p>{euros(total)}{cible ? ` sur ${euros(cible)}` : ''}</p>
        {cible && <div className="h-3 rounded-full bg-poudre"><div className="h-3 rounded-full bg-or" style={{ width: Math.min(100, (100 * total) / cible) + '%' }} /></div>}
        <div className="mt-4 flex h-28 items-end gap-1" role="img" aria-label={`Épargne par mois en ${annee}`}>
          {parMois.map((n, i) => <div key={i} title={euros(n)} className="flex-1 rounded-t-full bg-or" style={{ height: (100 * n) / haut + '%' }} />)}
        </div>
        <div className="flex gap-1 border-t border-or text-center text-xs">{[...'JFMAMJJASOND'].map((l, i) => <span key={i} className="flex-1">{l}</span>)}</div>
      </section>
    </div>
  )
}

function Depense({ jour, min, max, ajouter }) {
  const [montant, setMontant] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(jour)
  async function envoyer(e) {
    e.preventDefault()
    if (lire(montant) > 0 && (await ajouter({ montant: lire(montant), note: note.trim(), jour: date || jour }))) { setMontant(''); setNote('') }
  }
  return (
    <form onSubmit={envoyer} className="space-y-2 rounded-3xl bg-poudre p-3">
      <input inputMode="decimal" required value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="Montant dépensé (€)" aria-label="Montant dépensé" className={champ} />
      <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Pour quoi ?" aria-label="Note" className={champ} />
      <input type="date" value={date} min={min} max={max} onChange={(e) => setDate(e.target.value)} aria-label="Date" className={champ} />
      <button className={`${bouton} w-full`}>Ajouter la dépense</button>
    </form>
  )
}

function Transfert({ autres, disponible, transferer }) {
  const [montant, setMontant] = useState('')
  const n = lire(montant)
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <input inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="€ à déplacer" aria-label="Montant à déplacer" className="w-32 rounded-full border border-or bg-white px-3 py-2" />
      <select value="" aria-label="Déplacer vers" disabled={!(n > 0 && n <= disponible)} className="rounded-full border border-or bg-white px-3 py-2 disabled:opacity-40"
        onChange={async (e) => { if (await transferer(e.target.value, n)) setMontant('') }}>
        <option value="" disabled>Déplacer vers…</option>
        {autres.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
      </select>
      {n > disponible && <span role="alert">Il ne reste pas assez.</span>}
    </div>
  )
}
