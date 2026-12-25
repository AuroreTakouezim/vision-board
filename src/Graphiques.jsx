// Graphiques dessinés en SVG, sans bibliothèque
export function Anneau({ pourcent, taille = 80, texte }) {
  return (
    <figure className="flex flex-col items-center">
      <svg width={taille} height={taille} viewBox="0 0 36 36" role="img" aria-label={`${texte} : ${pourcent} %`}>
        <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.5" className="stroke-poudre" />
        {pourcent > 0 && <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.5" strokeLinecap="round"
          strokeDasharray={`${pourcent} 100`} transform="rotate(-90 18 18)" className="stroke-or" />}
        <text x="18" y="21" textAnchor="middle" fontSize="8" className="fill-prune font-bold">{pourcent}%</text>
      </svg>
      <figcaption className="text-center text-sm">{texte}</figcaption>
    </figure>
  )
}

// Des colonnes, une par jour. valeurs = [{ jour, n }]
export function Colonnes({ titre, valeurs, max }) {
  const haut = max || Math.max(1, ...valeurs.map((v) => v.n))
  return (
    <section className="rounded-3xl bg-white p-4">
      <h4 className="font-titre text-2xl italic">{titre}</h4>
      <div className="mt-3 flex h-28 items-end gap-px">
        {valeurs.map((v) => (
          <div key={v.jour} title={`${v.jour.slice(8)} : ${v.n}`} className="flex-1 rounded-t-full bg-or"
            style={{ height: `${(100 * v.n) / haut}%` }} />
        ))}
      </div>
      <div className="flex justify-between border-t border-or text-xs">
        <span>{Number(valeurs[0]?.jour.slice(8))}</span><span>{Number(valeurs.at(-1)?.jour.slice(8))}</span>
      </div>
    </section>
  )
}
