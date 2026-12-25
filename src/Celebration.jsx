export default function Celebration({ titre, fermer }) {
  return (
    <div role="dialog" aria-label="Objectif accompli" onClick={fermer} className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-prune/90 p-8 text-center text-nacre">
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} aria-hidden="true" className="pluie" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) / 5}s` }}>{i % 3 ? '●' : '✦'}</span>
      ))}
      <div>
        <p className="font-titre text-5xl italic">Bravo !</p>
        <p className="mt-4">« {titre} » est accompli.</p>
        <button className="mt-6 rounded-full bg-nacre px-6 py-3 text-prune">Continuer</button>
      </div>
    </div>
  )
}
