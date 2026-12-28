import { useState } from 'react'
import Menu from './Menu.jsx'
import Budget from './Budget.jsx'
import Objectifs from './Objectifs.jsx'
import Accueil from './Accueil.jsx'
import Aujourdhui from './Aujourdhui.jsx'
import TableauDeBord from './TableauDeBord.jsx'
import './effets.js'
import { supabase } from './supabase.js'

const onglets = ['Accueil', 'Tableau de bord', 'Aujourd’hui', 'Menu', 'Budget', 'Objectifs']

export default function Carnet() {
  const [onglet, setOnglet] = useState(onglets[0])

  const [cible, setCible] = useState(null) // objectif choisi depuis l'accueil
  const icones = ['❀', '◔', '✓', '♨', '€', '✦']
  const aller = (nom, id = null) => { setCible(id); setOnglet(nom); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <div className={`mx-auto pb-28 ${onglet === 'Objectifs' ? 'max-w-6xl' : 'max-w-3xl'}`}>
      <nav aria-label="Navigation" className="fixed inset-x-3 bottom-3 z-40 mx-auto flex max-w-md rounded-full border border-or bg-prune/95 p-1.5 text-nacre shadow-2xl backdrop-blur">
        {/* la pastille glisse sous l'onglet actif */}
        <span aria-hidden="true" className="absolute inset-y-1.5 left-1.5 w-[calc((100%-0.75rem)/6)] rounded-full bg-nacre transition-transform duration-500 ease-out"
          style={{ transform: `translateX(${100 * onglets.indexOf(onglet)}%)` }} />
        {onglets.map((nom, i) => (
          <button key={nom} onClick={() => aller(nom)} aria-current={nom === onglet ? 'page' : undefined}
            className={`relative flex-1 py-1 text-[10px] leading-tight ${nom === onglet ? 'font-bold text-prune' : ''}`}>
            <span className="block text-xl" aria-hidden="true">{icones[i]}</span>
            {nom === 'Tableau de bord' ? 'Bilan' : nom === 'Aujourd’hui' ? 'Jour' : nom}
          </button>
        ))}
      </nav>
      {/* key : l'animation d'entrée rejoue à chaque changement d'onglet */}
      <main key={onglet} className={`entree m-3 overflow-hidden rounded-t-[10rem] border border-or bg-nacre text-center ${onglet === 'Accueil' ? '' : onglet === 'Objectifs' ? 'px-3 sm:px-8 pt-20 pb-10' : 'px-4 sm:px-12 pt-20 pb-10'}`}>
        {onglet === 'Accueil' ? <Accueil ouvrir={(id) => aller('Objectifs', id)} /> : <h1 className="font-titre text-4xl italic">{onglet}</h1>}
        {onglet === 'Menu' && <Menu />}
        {onglet === 'Budget' && <Budget />}
        {onglet === 'Objectifs' && <Objectifs initial={cible} />}
        {onglet === 'Aujourd’hui' && <Aujourdhui />}
        {onglet === 'Tableau de bord' && <TableauDeBord />}
        <button onClick={() => supabase.auth.signOut()} className="my-8 underline">Se déconnecter</button>
      </main>
    </div>
  )
}
