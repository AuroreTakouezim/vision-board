// Attend la réponse de Supabase et signale les erreurs
export async function ok(requete) {
  const { data, error } = await requete
  if (error) throw new Error(error.message)
  return data
}

// Date du jour au format 2027-01-31, à l'heure de ton appareil
export const aujourdhui = () => new Date().toLocaleDateString('fr-CA')
