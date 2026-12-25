export default function ChoixJours({ jours = [1, 2, 3, 4, 5, 6, 7], nom, changer }) {
  return (
    <div className="flex gap-1" role="group" aria-label={`Jours de ${nom}`}>
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((lettre, i) => {
        const n = i + 1
        const actif = jours.includes(n)
        return (
          <button key={n} type="button" aria-pressed={actif} aria-label={`Jour ${n}`}
            disabled={actif && jours.length === 1}
            onClick={() => changer(actif ? jours.filter((j) => j !== n) : [...jours, n].sort())}
            className={`size-9 rounded-full border border-or text-sm ${actif ? 'bg-prune font-bold text-nacre' : 'bg-white'}`}>
            {lettre}
          </button>
        )
      })}
    </div>
  )
}
