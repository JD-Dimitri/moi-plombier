import { site, telHref, waHref, mailHref, isPlaceholder, fullAddress, delayText } from '../config/site.js'
import Seo from '../components/Seo.jsx'
import Icon from '../components/Icon.jsx'
import ContactForm from '../components/ContactForm.jsx'
import { PageHero } from './Services.jsx'

export default function Contact() {
  return (
    <>
      <Seo
        title={`Contact & devis — Plombier ${site.zone.name} 24h/24 | ${site.brand}`}
        description={`Appelez, écrivez sur WhatsApp ou demandez un devis à ${site.brand}, plombier dans le ${site.zone.label}. ${site.promise}.`}
        path="/contact"
      />
      <PageHero
        kicker="Contact"
        title="Appelez, écrivez ou demandez un devis"
        lead={`Pour une urgence, l’appel est le plus rapide. ${delayText()}.`}
        crumbs={[{ label: 'Contact' }]}
      />

      <section className="section" id="devis">
        <div className="container contact">
          <div className="contact__cards">
            <a className="contact-card contact-card--call" href={telHref()}>
              <Icon name="phone" size={28} />
              <span className="contact-card__label">Téléphone — {site.hours}</span>
              <strong>{site.phone.display}</strong>
            </a>
            <a className="contact-card contact-card--wa" href={waHref()} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" size={28} />
              <span className="contact-card__label">WhatsApp — photos bienvenues</span>
              <strong>Envoyer un message</strong>
            </a>
            <a className="contact-card" href={mailHref()}>
              <Icon name="mail" size={28} />
              <span className="contact-card__label">Email</span>
              <strong>{site.email}</strong>
            </a>
            {!isPlaceholder(site.address.street) && (
              <div className="contact-card contact-card--static">
                <Icon name="pin" size={28} />
                <span className="contact-card__label">Adresse</span>
                <strong>{fullAddress()}</strong>
              </div>
            )}
          </div>

          <div className="contact__form">
            <h2 className="h2">Demande de devis</h2>
            <p className="muted">Réponse rapide. Le prix est toujours annoncé avant les travaux.</p>
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  )
}
