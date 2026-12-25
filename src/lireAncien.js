// Lit l'ancien index.html comme du TEXTE : rien de ce fichier n'est exécuté
export function lireAncien(texte) {
  const photos = texte.match(/const I\s*=\s*(\{[\s\S]*?\});/)
  const objectifs = texte.match(/const G\s*=\s*(\[[\s\S]*?\]);/)
  if (!photos || !objectifs) throw new Error('Ce fichier n’est pas ton ancien vision board.')
  const titres = texte.match(/class="hero">[\s\S]*?<div><p>([^<$]*)<\/p><h1>([^<$]*)<\/h1>/)
  return {
    images: JSON.parse(photos[1]),
    objectifs: JSON.parse(objectifs[1].replace(/'/g, '"')),
    accueil: titres ? { sous_titre: titres[1], titre: titres[2] } : null,
  }
}
