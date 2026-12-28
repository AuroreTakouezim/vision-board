import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { ok, aujourdhui } from './outils.js'
import { champ, bouton } from './Elements.jsx'

// Gardé en mémoire : le minuteur continue quand tu changes d'onglet
let garde = null

export default function Focus() {
  const [duree, setDuree] = useState(25)
  const [sujet, setSujet] = useState('')
  const [minuteur, setEtat] = useState(garde) // { fin, reste, duree, sujet }
  const [maintenant, setMaintenant] = useState(() => Date.now())
  const [seances, setSeances] = useState([])
  const [message, setMessage] = useState('')
  const changer = (m) => { garde = m; setEtat(m) }
  const jour = aujourdhui()

  const charger = () => ok(supabase.from('focus').select('*').eq('jour', aujourdhui())).then(setSeances, (e) => setMessage(e.message))
  useEffect(() => { charger() }, [jour])

  // On compare à l'heure de fin : juste même si l'écran s'est éteint
  const reste = minuteur ? (minuteur.fin ? Math.max(0, Math.ceil((minuteur.fin - maintenant) / 1000)) : minuteur.reste) : duree * 60

  useEffect(() => {
    if (!minuteur?.fin) return
    const tic = setInterval(() => setMaintenant(Date.now()), 500)
    return () => clearInterval(tic)
  }, [minuteur?.fin])

  useEffect(() => {
    if (!minuteur || reste > 0 || !garde) return
    const fini = garde
    changer(null) // avant l'envoi, pour n'enregistrer qu'une fois
    navigator.vibrate?.([300, 150, 300])
    ok(supabase.from('focus').insert({ jour: aujourdhui(), minutes: fini.duree, sujet: fini.sujet }))
      .then(() => { setMessage('✦ Bravo, séance terminée ✦'); charger() })
      .catch((e) => { changer(fini); setMessage('Non enregistrée : ' + e.message) })
  }, [reste])

  const demarrer = () => {
    setMessage('')
    setMaintenant(Date.now())
    changer({ fin: Date.now() + reste * 1000, duree: minuteur?.duree ?? duree, sujet: minuteur?.sujet ?? sujet.trim() })
  }
  const total = (minuteur?.duree ?? duree) * 60

  return (
    <section className="rounded-3xl bg-prune p-5 text-center text-nacre">
      <h3 className="font-titre text-3xl italic">Focus</h3>
      <div className="mx-auto my-3 flex size-44 items-center justify-center rounded-full"
        style={{ background: `conic-gradient(var(--color-or) ${100 - (100 * reste) / total}%, #ffffff22 0)` }}>
        <div role="timer" className="flex size-36 items-center justify-center rounded-full bg-prune font-titre text-5xl">
          {Math.floor(reste / 60)}:{String(reste % 60).padStart(2, '0')}
        </div>
      </div>
      {!minuteur ? (
        <>
          <div className="flex justify-center gap-2">
            {[15, 25, 50].map((n) => (
              <button key={n} aria-pressed={n === duree} onClick={() => setDuree(n)}
                className={`rounded-full border border-or px-4 py-2 ${n === duree ? 'bg-nacre font-bold text-prune' : ''}`}>{n} min</button>
            ))}
          </div>
          <input value={sujet} onChange={(e) => setSujet(e.target.value)} placeholder="Sur quoi tu te concentres ?" aria-label="Sujet" className={`${champ} my-3 text-prune`} />
          <button onClick={demarrer} className="w-full rounded-full bg-or py-3 font-bold text-prune">Lancer</button>
        </>
      ) : (
        <>
          <p className="mb-3">{minuteur.sujet}</p>
          <div className="flex justify-center gap-3">
            <button className={`${bouton} border border-or`} onClick={minuteur.fin ? () => changer({ ...minuteur, fin: null, reste }) : demarrer}>
              {minuteur.fin ? 'Pause' : 'Reprendre'}
            </button>
            <button className="px-4 py-2 underline" onClick={() => changer(null)}>Abandonner</button>
          </div>
        </>
      )}
      {message && <p role="status" className="mt-3">{message}</p>}
      <p className="mt-3 text-sm">Aujourd’hui : {seances.reduce((s, x) => s + x.minutes, 0)} min de concentration</p>
      {seances.map((s) => <p key={s.id} className="text-xs opacity-80">✦ {s.minutes} min {s.sujet}</p>)}
    </section>
  )
}
