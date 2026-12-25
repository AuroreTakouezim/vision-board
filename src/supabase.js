import { createClient } from '@supabase/supabase-js'

// Ces deux valeurs viennent de .env.local
const url = import.meta.env.VITE_SUPABASE_URL
const cle = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

// Protection : on refuse de démarrer avec une clé secrète
if (cle?.startsWith('sb_secret_')) throw new Error('Clé secrète interdite ici !')

export const supabase = createClient(url, cle)
