import type { SectionProps } from './SectionProps'
import { LinkIcon, WhatsappIcon } from '../components/icons'
import { PencilIcon } from '../components/PencilIcon'
import { resumeUrl } from '../lib/resumeUrl'
import { useContent } from '../i18n/LocaleContext'
import { TinPhone } from './TinPhone'
import './Contact.css'

export function Contact({ titleAs: Title = 'h2' }: SectionProps) {
  const { site, home } = useContent()
  const { contact } = home

  return (
    <section id="contato" className="contact" aria-labelledby="contato-titulo">
      <div className="container contact__inner">
        <Title id="contato-titulo" className="contact__title">
          {contact.title}
        </Title>
        <p className="lead contact__text">{contact.text}</p>
        <div className="contact__actions">
          <a href={contact.whatsapp.url} className="button button--primary button--large">
            <WhatsappIcon />
            {contact.whatsapp.label}
          </a>
          <a href={`mailto:${contact.email}`} className="button button--secondary button--large">
            <PencilIcon name="mail" />
            {contact.emailLabel}
          </a>
          <a href={resumeUrl(site)} download className="button button--secondary button--large">
            <PencilIcon name="download" />
            {site.resume.label}
          </a>
        </div>
        <div className="contact__links">
          {contact.links.map((link) => (
            <a key={link.url} href={link.url} className="button button--ghost contact__link">
              <span className="sketch-icon sketch-icon--orange">
                <LinkIcon url={link.url} />
              </span>
              {link.label}
            </a>
          ))}
        </div>
        <TinPhone />
        <ul className="contact__details">
          <li>{contact.email}</li>
          <li>{contact.location}</li>
          <li>{contact.workModes}</li>
          {contact.targetRoles && <li>{contact.targetRoles}</li>}
        </ul>
      </div>
    </section>
  )
}
