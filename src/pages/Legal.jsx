import { site, ownerName, fullAddress } from '../config/site.js'
import { Link } from '../router.jsx'
import Seo from '../components/Seo.jsx'
import { PageHero } from './Services.jsx'

function LegalLayout({ title, path, description, children }) {
  return (
    <>
      <Seo title={`${title} | ${site.brand}`} description={description} path={path} />
      <PageHero title={title} crumbs={[{ label: title }]} />
      <section className="section">
        <div className="container container--narrow legal">
          {children}
          <p className="muted">Dernière mise à jour : {site.lastLegalUpdate}</p>
        </div>
      </section>
    </>
  )
}

export function MentionsLegales() {
  const director = site.publicationDirector || ownerName()
  return (
    <LegalLayout title="Mentions légales" path="/mentions-legales" description={`Mentions légales du site ${site.domain}.`}>
      <h2>Éditeur du site</h2>
      <p>
        Le site {site.domain} est édité par <strong>{site.legalName}</strong> ({site.legalForm}), exploitant la marque {site.brand}.<br />
        Entrepreneur : {ownerName()}<br />
        Adresse : {fullAddress()}<br />
        SIREN : {site.siren} — SIRET : {site.siret}<br />
        Immatriculation : {site.rcsOrRm}<br />
        TVA intracommunautaire : {site.vat}<br />
        Téléphone : {site.phone.display} — Email : <a href={`mailto:${site.email}`}>{site.email}</a>
      </p>

      <h2>Directeur de la publication</h2>
      <p>{director}</p>

      <h2>Assurance professionnelle</h2>
      <p>
        Assurance responsabilité civile décennale souscrite auprès de {site.insurance.company}, contrat n° {site.insurance.policyNumber}.
        Couverture géographique : {site.insurance.coverage}.
      </p>

      <h2>Médiation de la consommation</h2>
      <p>
        Conformément aux articles L611-1 et suivants du Code de la consommation, le client consommateur peut recourir gratuitement au médiateur
        de la consommation : {site.mediator.name} — {site.mediator.url}.
      </p>

      <h2>Hébergement</h2>
      <p>
        {site.hosting.name} — {site.hosting.address} — Tél. {site.hosting.phone} — <a href={site.hosting.url} target="_blank" rel="noopener noreferrer">{site.hosting.url.replace('https://', '')}</a>
      </p>

      <h2>Conception, développement et maintenance</h2>
      <p>
        Site conçu, développé et maintenu par <strong>{site.developer.name}</strong> ({site.developer.company})<br />
        Site : <a href={site.developer.url} target="_blank" rel="noopener">{site.developer.url.replace('https://', '')}</a> — Email : <a href={`mailto:${site.developer.email}`}>{site.developer.email}</a>
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>
        L’ensemble des contenus du site (textes, logo, éléments graphiques) est la propriété de {site.legalName}, sauf mention contraire.
        Toute reproduction sans autorisation est interdite.
      </p>

      <h2>Données personnelles</h2>
      <p>Voir la <Link to="/politique-de-confidentialite">politique de confidentialité</Link>.</p>
    </LegalLayout>
  )
}

export function Confidentialite() {
  return (
    <LegalLayout title="Politique de confidentialité" path="/politique-de-confidentialite" description={`Comment ${site.brand} traite les données personnelles collectées sur ${site.domain}.`}>
      <h2>Responsable du traitement</h2>
      <p>{site.legalName} — {ownerName()} — {fullAddress()} — <a href={`mailto:${site.email}`}>{site.email}</a></p>

      <h2>Données collectées</h2>
      <p>
        Via le formulaire de contact : nom, téléphone, email (facultatif), commune (facultative), type d’intervention et message.
        Aucune donnée n’est collectée à votre insu. Le site ne dépose pas de cookie de mesure d’audience
        {site.googleAdsId ? ', à l’exception des traceurs Google Ads, soumis à votre consentement' : ''}.
      </p>

      <h2>Finalité et base légale</h2>
      <p>
        Les données servent uniquement à répondre à votre demande (rappel, devis, intervention). Base légale : votre consentement,
        recueilli par la case à cocher du formulaire, et les mesures précontractuelles prises à votre demande.
      </p>

      <h2>Destinataires</h2>
      <p>
        Les données sont destinées à {site.owner.firstName}, seul destinataire commercial. Elles sont hébergées en France chez {site.hosting.name}.
        Elles ne sont ni vendues, ni cédées, ni utilisées à des fins publicitaires.
      </p>
      <p>
        <strong>Prestataire technique :</strong> {site.developer.name} ({site.developer.company},{' '}
        <a href={site.developer.url} target="_blank" rel="noopener">{site.developer.url.replace('https://', '')}</a>), qui a réalisé le site et en assure
        la maintenance, peut accéder aux données de façon ponctuelle, uniquement pour les besoins de ces opérations techniques et sans
        les utiliser pour son propre compte (sous-traitant au sens de l’article 28 du RGPD).
      </p>

      <h2>Durée de conservation</h2>
      <p>{site.dataRetention}, puis suppression automatique.</p>

      <h2>Vos droits</h2>
      <p>
        Vous disposez d’un droit d’accès, de rectification, d’effacement, de limitation, d’opposition et de portabilité, ainsi que du droit
        de retirer votre consentement à tout moment. Écrivez à <a href={`mailto:${site.email}`}>{site.email}</a>.
        Vous pouvez aussi introduire une réclamation auprès de la CNIL (<a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>).
      </p>

      <h2>Sécurité</h2>
      <p>
        Le site est servi en HTTPS. Les demandes sont stockées sur un serveur non accessible publiquement. Les mesures techniques de
        sécurité (chiffrement des mots de passe, protection contre les envois abusifs, sauvegardes) sont mises en place et suivies par{' '}
        {site.developer.name}, prestataire technique du site.
      </p>
    </LegalLayout>
  )
}

export function Conditions() {
  return (
    <LegalLayout title="Conditions d’utilisation" path="/conditions-utilisation" description={`Conditions d’utilisation du site ${site.domain}.`}>
      <h2>Objet</h2>
      <p>
        Le site {site.domain} présente l’activité de plomberie de {site.brand} et permet de la contacter. L’utilisation du site implique
        l’acceptation des présentes conditions.
      </p>

      <h2>Informations et tarifs</h2>
      <p>
        Les informations du site sont données à titre indicatif. Aucune prestation n’est vendue en ligne : le prix de chaque intervention
        est annoncé au client avant les travaux, et seul le devis ou l’accord donné sur place engage les parties.
      </p>

      <h2>Responsabilité</h2>
      <p>
        L’éditeur s’efforce d’assurer l’exactitude des informations publiées, sans pouvoir garantir l’absence d’erreur. Il ne saurait être
        tenu responsable d’une indisponibilité du site ni du contenu des sites vers lesquels il renvoie.
      </p>

      <h2>Propriété intellectuelle</h2>
      <p>Les contenus du site sont protégés. Toute reproduction, totale ou partielle, sans autorisation écrite est interdite.</p>

      <h2>Réalisation du site</h2>
      <p>
        Le site a été conçu et développé par {site.developer.name} ({site.developer.company}) —{' '}
        <a href={site.developer.url} target="_blank" rel="noopener">{site.developer.url.replace('https://', '')}</a>. Pour signaler un
        problème technique sur le site : <a href={`mailto:${site.developer.email}`}>{site.developer.email}</a>.
      </p>

      <h2>Droit applicable</h2>
      <p>Les présentes conditions sont soumises au droit français.</p>
    </LegalLayout>
  )
}
