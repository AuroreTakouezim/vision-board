// Petite gerbe de perles là où l'on touche un bouton ou une case
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('button, label, input[type="checkbox"]')) return
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (let i = 0; i < 8; i++) {
    const p = document.createElement('span')
    p.className = 'eclat'
    p.textContent = i % 2 ? '✦' : '●'
    p.style.left = e.clientX + 'px'
    p.style.top = e.clientY + 'px'
    p.style.setProperty('--x', Math.cos((i * Math.PI) / 4) * 45 + 'px')
    p.style.setProperty('--y', Math.sin((i * Math.PI) / 4) * 45 + 'px')
    document.body.append(p)
    setTimeout(() => p.remove(), 700)
  }
})
