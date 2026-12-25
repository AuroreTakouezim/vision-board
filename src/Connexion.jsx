import { useState } from 'react'
import { supabase } from './supabase.js'

const champ = 'w-full rounded-full border border-or bg-white px-5 py-3 text-base'

export default function Connexion() {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [erreur, setErreur] = useState('')
  const [envoi, setEnvoi] = useState(false)

  async function seConnecter(e) {
    e.preventDefault() // évite que la page se recharge
    setEnvoi(true)
    setErreur('')
    const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse })
    if (error) setErreur('Connexion impossible : ' + error.message)
    setEnvoi(false)
  }

  return (
    <main className="mx-auto max-w-sm px-6 py-10">
      <div className="rounded-t-full border border-or bg-nacre px-6 pt-24 pb-8 text-center">
        <h1 className="font-titre text-5xl italic">Mon carnet</h1>
        <form onSubmit={seConnecter} className="mt-8 space-y-3">
          <input className={champ} type="email" placeholder="E-mail" aria-label="E-mail"
            autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={champ} type="password" placeholder="Mot de passe" aria-label="Mot de passe"
            autoComplete="current-password" required value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
          <button disabled={envoi} className="w-full rounded-full bg-prune py-3 font-bold text-nacre disabled:opacity-50">
            {envoi ? 'Connexion…' : 'Entrer'}
          </button>
          {erreur && <p role="alert" className="text-sm">{erreur}</p>}
        </form>
      </div>
    </main>
  )
}
