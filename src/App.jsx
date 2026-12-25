import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import Connexion from './Connexion.jsx'
import Carnet from './Carnet.jsx'

export default function App() {
  // undefined = on vérifie ; null = pas connectée
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    // Supabase nous prévient à chaque connexion et déconnexion
    const { data } = supabase.auth.onAuthStateChange((_evenement, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="p-8 text-center">Un instant…</p>
  return session ? <Carnet /> : <Connexion />
}
