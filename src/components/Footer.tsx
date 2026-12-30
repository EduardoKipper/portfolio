import { LinkIcon } from './icons'
import { useContent } from '../i18n/LocaleContext'
import { PageLink } from './PageLink'
import { PencilIcon } from './PencilIcon'
import './Footer.css'

const currentYear = new Date().getFullYear()

interface FooterProps {
  /** Acorda o dragão do rodapé (src/dragon). */
  onWakeDragon: () => void
  /** A frase que a luta deixou no lugar da original. */
  afterDragon: string | null
}

export function Footer({ onWakeDragon, afterDragon }: FooterProps) {
  const { site, home } = useContent()
  const tagline = afterDragon ?? site.footer.tagline

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__status">
          {/* O ano do HTML pré-renderizado pode ser anterior ao do navegador. */}
          <p className="site-footer__name" suppressHydrationWarning>
            © {currentYear} {site.brand.name}
          </p>
          {tagline && (
            <DragonLine text={tagline} action={site.palette.dragon} onWake={onWakeDragon} />
          )}
        </div>
        <nav aria-label={site.footer.socialLabel}>
          <ul className="site-footer__links">
            {[home.contact.whatsapp, ...home.contact.links].map((link) => (
              <li key={link.url}>
                <a href={link.url}>
                  <LinkIcon url={link.url} />
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <PageLink anchor="inicio">
                <PencilIcon name="arrow-up" />
                {site.footer.backToTop}
              </PageLink>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  )
}

interface DragonLineProps {
  text: string
  action: string
  onWake: () => void
}

/** "Nenhum dragão foi ferido na criação deste site. Ainda.": a última frase é um botão. */
function DragonLine({ text, action, onWake }: DragonLineProps) {
  const [, start, last] = /^(.*[.!?]\s+)?(.+)$/s.exec(text) ?? ['', '', text]
  return (
    <p className="site-footer__dragon meta">
      {start}
      <button type="button" aria-label={`${last} ${action}`} onClick={onWake}>
        {last}
      </button>
    </p>
  )
}
