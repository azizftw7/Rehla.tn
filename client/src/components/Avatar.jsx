import { useState } from 'react'
import './Avatar.css'

/**
 * Photo de profil en arche (US1.6), ou l'initiale du nom s'il n'y a pas de photo
 * (ou si elle ne se charge pas).
 * - size : xs (barre de navigation), sm (avis), md (carte voyageur), lg, xl (page Mon compte)
 * - tone : couleur du fond de l'initiale (bleu ou bougainvillier)
 * - alt : texte alternatif de la photo. Vide par défaut : le nom est déjà écrit à côté.
 */
export default function Avatar({
  name,
  src,
  size = 'sm',
  tone = 'bleu',
  alt = '',
  className = '',
}) {
  // On retient l'URL en échec : une nouvelle photo (autre URL) est de nouveau tentée.
  const [failedSrc, setFailedSrc] = useState(null)
  const showPhoto = Boolean(src) && failedSrc !== src
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?'
  const decorative = !showPhoto || !alt

  return (
    <span
      className={`avatar avatar--${size} avatar--${tone} arche ${className}`.trim()}
      aria-hidden={decorative || undefined}
      data-photo={showPhoto || undefined}
    >
      {showPhoto ? (
        <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} />
      ) : (
        initial
      )}
    </span>
  )
}
