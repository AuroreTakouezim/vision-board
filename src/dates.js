import { useEffect, useState } from 'react'
import { aujourdhui } from './outils.js'

// Midi évite les surprises lors des changements d'heure
const lire = (j) => new Date(j + 'T12:00')
const ecrire = (d) => d.toLocaleDateString('fr-CA')

export const dire = (j, options) => lire(j).toLocaleDateString('fr-FR', options)
export function plusJours(j, n) { const d = lire(j); d.setDate(d.getDate() + n); return ecrire(d) }
export function plusMois(j, n) { const d = lire(j.slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); return ecrire(d) }

// Premier et dernier jour affichés selon la vue
export function periode(jour, vue) {
  if (vue === 'jour') return [jour, jour]
  if (vue === 'semaine') {
    const lundi = plusJours(jour, -((lire(jour).getDay() + 6) % 7))
    return [lundi, plusJours(lundi, 6)]
  }
  return [jour.slice(0, 8) + '01', plusJours(plusMois(jour, 1), -1)]
}

export function joursEntre(debut, fin) {
  const jours = []
  for (let j = debut; j <= fin; j = plusJours(j, 1)) jours.push(j)
  return jours
}

// La date du jour, qui change toute seule après minuit
export function useAujourdhui() {
  const [jour, setJour] = useState(aujourdhui)
  useEffect(() => {
    const verifier = () => setJour(aujourdhui())
    const minuteur = setInterval(verifier, 15000)
    document.addEventListener('visibilitychange', verifier) // retour sur l'appli
    return () => { clearInterval(minuteur); document.removeEventListener('visibilitychange', verifier) }
  }, [])
  return jour
}
