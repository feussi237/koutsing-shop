import { assetUrl } from '../lib/api'
import { useState, type ImgHTMLAttributes } from 'react'

/** Image de la maquette, avec emplacement réservé tant que le fichier est absent. */
export function Photo({ src, alt, className = '' }: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState<string>()

  if (!src || failed === src) {
    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className={`flex items-center justify-center overflow-hidden rounded border border-dashed border-[#c6cdd5] bg-soft p-1 text-center text-[10px] text-muted ${className}`}
      >
        <span className="line-clamp-2">{alt}</span>
      </div>
    )
  }
  return <img src={assetUrl(src)} alt={alt} onError={() => setFailed(String(src))} className={className} />
}

/** Zoom léger de l'image quand le curseur la survole (désactivé si l'utilisateur préfère moins d'animations). */
export const zoomImg = 'transition-transform duration-300 ease-out group-hover/zoom:scale-[1.07] motion-reduce:transition-none motion-reduce:group-hover/zoom:scale-100'

export function ZoomPhoto({ src, alt, className = '', boxClassName = '' }: { src?: string; alt?: string; className?: string; boxClassName?: string }) {
  return (
    <span className={`group/zoom block overflow-hidden ${boxClassName}`}>
      <Photo src={src} alt={alt} className={`${zoomImg} ${className}`} />
    </span>
  )
}

export function Icon({ name, size }: { name: string; size: number }) {
  return (
    <span className="block shrink-0" style={{ width: size, height: size }}>
      <img
        src={`/assets/${name}.svg`}
        alt=""
        className="block size-full"
        onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
      />
    </span>
  )
}
