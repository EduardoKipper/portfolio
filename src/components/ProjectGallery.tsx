import type { Project } from '../content/schema'
import { assetUrl } from '../lib/assetUrl'
import './ProjectGallery.css'

interface ProjectGalleryProps {
  title: string
  items: NonNullable<Project['gallery']>
}

/** Telas do projeto. Cada uma abre a imagem inteira, porque aqui o texto delas fica pequeno. */
export function ProjectGallery({ title, items }: ProjectGalleryProps) {
  return (
    <section className="container project-gallery" aria-labelledby="telas">
      <h2 id="telas">{title}</h2>
      <ul className="project-gallery__list">
        {items.map((item) => (
          <li key={item.src} data-upright={item.height > item.width || undefined}>
            <figure>
              <a href={assetUrl(item.src)}>
                <img
                  src={assetUrl(item.src)}
                  alt={item.alt}
                  width={item.width}
                  height={item.height}
                  loading="lazy"
                />
              </a>
              <figcaption>{item.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}
