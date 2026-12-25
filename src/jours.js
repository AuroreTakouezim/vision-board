export const numeroJour = (j) => new Date(j + 'T12:00').getDay() || 7 // 1 = lundi
export const prevue = (h, j) => (h.jours ?? [1, 2, 3, 4, 5, 6, 7]).includes(numeroJour(j))
