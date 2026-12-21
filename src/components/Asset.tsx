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
