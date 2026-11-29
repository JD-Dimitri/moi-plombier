/**
 * Contenus du site : services, zones, FAQ, réassurance.
 * Les informations d'entreprise viennent de src/config/site.js.
 */
import { site } from '../config/site.js'

export const services = [
  {
    slug: 'plomberie-urgence',
    // SEO : H1 avec le mot-clé principal + mots-clés secondaires (voir SEO.md)
    h1: `Plombier urgence dans le ${site.zone.label}`,
    keywords: ["plombier urgence Val d'Oise", 'plombier 24h/24 95', "fuite d'eau", 'dégât des eaux', 'plombier Cergy', 'plombier Argenteuil', 'réparation fuite', 'dépannage plomberie rapide'],
    code: '01',
    icon: 'drop',
    title: 'Plomberie urgence',
    menuTitle: 'Plomberie urgence',
    seoTitle: `Plombier urgence ${site.zone.name} 24h/24 — Fuite, dégât des eaux`,
    seoDescription: `Fuite d’eau, dégât des eaux, robinet ou vanne qui lâche : intervention de plomberie en urgence 24h/24 dans le ${site.zone.label}. ${site.promise}.`,
    short: 'Fuite, dégât des eaux, robinetterie, vanne d’arrêt : mise en sécurité puis réparation.',
    intro:
      'Une fuite ne prévient pas. Nous intervenons pour couper l’arrivée d’eau, sécuriser votre logement et réparer durablement — de jour comme de nuit, week-end compris.',
    signs: [
      'Eau qui coule sous l’évier, derrière les WC ou au plafond',
      'Compteur d’eau qui tourne alors que tout est fermé',
      'Robinet ou mitigeur qui goutte en continu',
      'Vanne d’arrêt bloquée ou qui fuit',
      'Tache d’humidité qui s’étend sur un mur',
    ],
    prestations: [
      'Recherche et réparation de fuite',
      'Mise en sécurité après dégât des eaux',
      'Réparation et remplacement de robinetterie',
      'Réparation de canalisations (cuivre, PER, multicouche, PVC)',
      'Remplacement de vanne d’arrêt',
      'Changement de flexibles et de joints',
    ],
    faq: [
      {
        q: 'Que faire en attendant votre arrivée ?',
        a: 'Fermez la vanne d’arrêt générale (souvent près du compteur), coupez l’électricité si l’eau approche d’une prise ou d’un appareil, et épongez pour limiter les dégâts. Prenez quelques photos pour votre assurance.',
      },
      {
        q: 'Vous fournissez une facture pour l’assurance ?',
        a: 'Oui. Une facture détaillée vous est remise après l’intervention, à transmettre à votre assureur avec votre déclaration de sinistre.',
      },
    ],
  },
  {
    slug: 'chauffage-chauffe-eau',
    // SEO : H1 avec le mot-clé principal + mots-clés secondaires (voir SEO.md)
    h1: `Dépannage chauffe-eau dans le ${site.zone.label}`,
    keywords: ["dépannage chauffe-eau Val d'Oise", "ballon d'eau chaude en panne", "plus d'eau chaude", 'groupe de sécurité qui fuit', 'remplacement chauffe-eau', 'radiateur froid', 'purge radiateur'],
    code: '02',
    icon: 'flame',
    title: 'Chauffage & chauffe-eau',
    menuTitle: 'Chauffage & chauffe-eau',
    seoTitle: `Dépannage chauffe-eau et chauffage ${site.zone.name} — Ballon, chaudière, radiateurs`,
    seoDescription: `Plus d’eau chaude, ballon qui fuit, groupe de sécurité, radiateurs froids : dépannage chauffe-eau et chauffage dans le ${site.zone.label}. ${site.promise}.`,
    short: 'Ballon électrique, groupe de sécurité, chaudière, radiateurs, robinets thermostatiques.',
    intro:
      'Plus d’eau chaude ou un radiateur qui reste froid ? Nous diagnostiquons la panne, vous annonçons le prix et remettons votre installation en service.',
    signs: [
      'Plus d’eau chaude ou eau tiède seulement',
      'Ballon qui fuit ou groupe de sécurité qui coule en permanence',
      'Disjoncteur qui saute quand le chauffe-eau chauffe',
      'Radiateurs froids en haut ou qui font du bruit',
      'Pression de chaudière qui chute',
    ],
    prestations: [
      'Dépannage et remplacement de ballon électrique',
      'Remplacement du groupe de sécurité',
      'Détartrage, anode, résistance, thermostat',
      'Dépannage de chaudière (hors gaz : mise en sécurité et orientation)',
      'Purge et équilibrage des radiateurs',
      'Pose de robinets thermostatiques',
    ],
    faq: [
      {
        q: 'Réparer ou remplacer mon chauffe-eau ?',
        a: 'Tout dépend de son âge, de l’état de la cuve et de la pièce en cause. Après diagnostic, nous vous présentons les deux options avec leur prix, et vous choisissez.',
      },
      {
        q: 'Je sens une odeur de gaz, je vous appelle ?',
        a: 'Non : sortez du logement sans toucher aux interrupteurs et appelez GRDF Urgence Sécurité Gaz au 0 800 47 33 33 (gratuit, 24h/24).',
      },
    ],
  },
  {
    slug: 'canalisation-debouchage',
    // SEO : H1 avec le mot-clé principal + mots-clés secondaires (voir SEO.md)
    h1: `Débouchage WC et canalisation dans le ${site.zone.label}`,
    keywords: ["débouchage WC Val d'Oise", 'WC bouché', 'évier bouché', 'débouchage canalisation', 'hydrocurage', 'furet', 'colonne bouchée'],
    code: '03',
    icon: 'pipe',
    title: 'Canalisation & débouchage',
    menuTitle: 'Canalisation & débouchage',
    seoTitle: `Débouchage WC et canalisation ${site.zone.name} — Évier, douche, colonne`,
    seoDescription: `WC bouché, évier ou douche qui n’évacue plus, colonne engorgée : débouchage au furet ou par hydrocurage dans le ${site.zone.label}. ${site.promise}.`,
    short: 'WC, évier, douche, colonne : débouchage au furet ou par hydrocurage.',
    intro:
      'Évacuation lente, odeurs, refoulement : nous localisons le bouchon et dégageons la canalisation avec le matériel adapté, sans casse inutile.',
    signs: [
      'WC qui se vide mal ou déborde',
      'Évier, lavabo ou douche qui évacue lentement',
      'Gargouillements et mauvaises odeurs',
      'Refoulement d’eau sale dans un autre appareil',
      'Engorgement d’une colonne d’immeuble',
    ],
    prestations: [
      'Débouchage de WC',
      'Débouchage d’évier, lavabo, douche et baignoire',
      'Débouchage de colonne d’évacuation',
      'Débouchage au furet manuel ou électrique',
      'Hydrocurage des canalisations',
      'Conseils d’entretien pour éviter la récidive',
    ],
    faq: [
      {
        q: 'Les produits déboucheurs, c’est une bonne idée ?',
        a: 'Avec modération : les produits très corrosifs abîment les joints et certaines canalisations, et ne viennent pas à bout d’un vrai bouchon. Évitez de les mélanger.',
      },
      {
        q: 'Intervenez-vous en copropriété ?',
        a: 'Oui, pour les particuliers comme pour les syndics, y compris sur les colonnes communes.',
      },
    ],
  },
  {
    slug: 'salle-de-bain',
    // SEO : H1 avec le mot-clé principal + mots-clés secondaires (voir SEO.md)
    h1: `Plombier salle de bain dans le ${site.zone.label}`,
    keywords: ['pose WC suspendu', 'remplacement WC', 'installation douche', 'remplacement baignoire par douche', 'meuble vasque', 'plombier salle de bain 95'],
    code: '04',
    icon: 'bath',
    title: 'Salle de bain',
    menuTitle: 'Salle de bain',
    seoTitle: `Plombier salle de bain ${site.zone.name} — WC suspendu, douche, baignoire`,
    seoDescription: `Pose et remplacement de WC (dont suspendu), douche, baignoire, meuble vasque et raccordements dans le ${site.zone.label}. ${site.promise}.`,
    short: 'WC (dont suspendu), douche, baignoire, meuble vasque et raccordements.',
    intro:
      'Remplacer un WC, installer une douche ou raccorder un meuble vasque : nous réalisons les travaux de plomberie de votre salle de bain avec un prix fixé à l’avance.',
    signs: [
      'WC qui fuit au pied ou chasse d’eau qui coule',
      'Envie de passer à un WC suspendu',
      'Remplacement d’une baignoire par une douche',
      'Nouveau meuble vasque à raccorder',
      'Joints de douche ou de baignoire à refaire',
    ],
    prestations: [
      'Pose et remplacement de WC, dont WC suspendu (bâti-support)',
      'Réparation de chasse d’eau et mécanisme',
      'Installation de douche et receveur',
      'Pose et remplacement de baignoire',
      'Pose de meuble vasque et robinetterie',
      'Raccordements alimentation et évacuation',
    ],
    faq: [
      {
        q: 'Pouvez-vous fournir le matériel ?',
        a: 'Oui, ou poser celui que vous avez acheté. Le devis précise clairement ce qui est fourni et ce qui est posé.',
      },
      {
        q: 'Combien de temps durent les travaux ?',
        a: 'Le remplacement d’un WC se fait en général dans la journée. Pour une douche ou une baignoire, la durée est indiquée sur le devis.',
      },
    ],
  },
]

export const serviceBySlug = (slug) => services.find((s) => s.slug === slug)

/**
 * Mots-clés du site (voir SEO.md). Ils servent à rédiger titres, H1 et textes ;
 * la balise meta keywords est ajoutée par principe mais Google l'ignore.
 */
export const siteKeywords = [
  'plombier Val d\'Oise', 'plombier 95', 'plombier urgence', 'plombier 24h/24',
  'dépannage plomberie', 'fuite d\'eau', 'chauffe-eau', 'débouchage WC',
  'plombier Cergy', 'plombier Pontoise', 'plombier Argenteuil', 'plombier Sarcelles',
]

/** Déroulé commun à toutes les interventions. */
export const steps = [
  { n: '01', title: 'Diagnostic', text: 'Nous identifions l’origine exacte du problème et mettons en sécurité si nécessaire.' },
  { n: '02', title: 'Prix annoncé', text: 'Vous connaissez le prix avant que les travaux commencent. Rien n’est fait sans votre accord.' },
  { n: '03', title: 'Réparation', text: 'Intervention avec des pièces adaptées, travail propre et soigné.' },
  { n: '04', title: 'Contrôle', text: 'Vérification de l’étanchéité et du bon fonctionnement, puis remise de la facture.' },
]

export const reassurance = [
  { icon: 'clock', title: '24h/24 — 7j/7', text: 'Nuits, week-ends et jours fériés' },
  { icon: 'tag', title: 'Prix annoncé avant travaux', text: 'Aucune surprise sur la facture' },
  { icon: 'file', title: 'Facture pour l’assurance', text: 'Remise après chaque intervention' },
  { icon: 'shield', title: 'Artisan assuré', text: 'Responsabilité civile et décennale' },
]

export const whyUs = [
  { title: 'Une seule personne responsable', text: `Vous avez affaire directement à ${site.owner.firstName}, l’artisan qui intervient. Pas de centre d’appels, pas de sous-traitance.` },
  { title: 'Prix clair, toujours avant', text: 'Le montant est annoncé après le diagnostic et avant toute réparation. Vous restez libre d’accepter ou non.' },
  { title: 'Mise en sécurité d’abord', text: 'En urgence, la priorité est de stopper la fuite et de protéger votre logement. La réparation vient ensuite.' },
  { title: 'Travail propre et vérifié', text: 'Protection des sols, nettoyage en fin de chantier et contrôle de l’installation avant de partir.' },
]

/** Les réponses qui dépendent de site.js sont des getters : elles suivent les contenus modifiés dans l'espace. */

/**
 * Communes desservies. Liste par défaut = principales communes du Val d'Oise.
 * [À CONFIRMER avec Christophe] : remplacer par sa vraie zone.
 */
export const communes = [
  'Cergy', 'Pontoise', 'Argenteuil', 'Sarcelles', 'Garges-lès-Gonesse', 'Franconville',
  'Goussainville', 'Bezons', 'Ermont', 'Villiers-le-Bel', 'Gonesse', 'Taverny',
  'Herblay-sur-Seine', 'Saint-Ouen-l’Aumône', 'Sannois', 'Eaubonne', 'Cormeilles-en-Parisis',
  'Montmorency', 'Deuil-la-Barre', 'Osny', 'Saint-Gratien', 'Soisy-sous-Montmorency',
  'Domont', 'Montigny-lès-Cormeilles', 'Jouy-le-Moutier', 'Vauréal', 'Éragny', 'Beaumont-sur-Oise',
]

export const faq = [
  {
    q: 'Intervenez-vous vraiment la nuit et le week-end ?',
    get a() { return `Oui, ${site.hours}, y compris les jours fériés. Appelez directement : vous tombez sur l’artisan, pas sur un standard.` },
  },
  {
    q: 'Combien coûte une intervention ?',
    a: 'Cela dépend de la panne et de l’heure. Le prix est toujours annoncé après le diagnostic et avant les travaux : vous décidez en connaissance de cause.',
  },
  {
    q: 'En combien de temps pouvez-vous être là ?',
    get a() { return site.interventionDelay
      ? `En général ${site.interventionDelay}, selon votre commune et la circulation.`
      : 'Le délai dépend de votre commune et de la circulation : il vous est indiqué au téléphone, au moment de l’appel.' },
  },
  {
    q: 'Quels moyens de paiement acceptez-vous ?',
    get a() { return site.paymentMethods.length
      ? `${site.paymentMethods.join(', ')}.`
      : 'Les moyens de paiement acceptés vous sont précisés au téléphone, avant l’intervention.' },
  },
  {
    q: 'Mon assurance peut-elle prendre en charge la réparation ?',
    a: 'En cas de dégât des eaux, souvent oui selon votre contrat. Nous vous remettons une facture détaillée à joindre à votre déclaration.',
  },
  {
    q: 'Où intervenez-vous ?',
    get a() { return `Dans tout le ${site.zone.label}. Consultez la page Zones d’intervention, ou appelez si votre commune n’y figure pas.` },
  },
]
