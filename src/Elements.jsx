import { useState } from 'react'

export const champ = 'w-full min-w-0 rounded-full border border-or bg-white px-4 py-2 text-base'
export const bouton = 'rounded-full bg-prune px-4 py-2 font-bold text-nacre'

// Bouton « Supprimer » qui demande toujours confirmation
export function Supprimer({ nom, action }) {
  const [demande, setDemande] = useState(false)
  if (!demande)
    return <button onClick={() => setDemande(true)} aria-label={`Supprimer ${nom}`} className="px-2 py-2 text-sm underline">Supprimer</button>
  return (
    <div role="alertdialog" className="w-full rounded-3xl bg-poudre p-3 text-sm">
      <p>Supprimer « {nom} » ? C’est définitif.</p>
      <div className="mt-2 flex justify-center gap-3">
        <button onClick={() => setDemande(false)} className="px-4 py-2 underline">Annuler</button>
        <button onClick={() => { setDemande(false); action() }} className={bouton}>Oui, supprimer</button>
      </div>
    </div>
  )
}

// Petit formulaire « Ajouter »
export function Ajout({ texte, action }) {
  const [valeur, setValeur] = useState('')
  async function envoyer(e) {
    e.preventDefault()
    if (valeur.trim() && (await action(valeur.trim()))) setValeur('')
  }
  return (
    <form onSubmit={envoyer} className="mt-3 flex gap-2">
      <input className={champ} value={valeur} onChange={(e) => setValeur(e.target.value)} placeholder={texte} aria-label={texte} />
      <button className={bouton}>Ajouter</button>
    </form>
  )
}

// Texte modifiable : on tape, puis on quitte le champ pour enregistrer
export function Texte({ valeur, nom, enregistrer, className = champ }) {
  return (
    <input key={valeur} defaultValue={valeur} aria-label={nom} className={className}
      onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
      onBlur={(e) => {
        const v = e.target.value.trim()
        if (v && v !== valeur) enregistrer(v)
        else e.target.value = valeur
      }} />
  )
}
