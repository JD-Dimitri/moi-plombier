# SEO — www.moi-plombier.fr

Objectif : apparaître dans le **pack local Google** (carte + 3 résultats) et dans les premiers résultats pour les recherches d'urgence en plomberie dans le **Val d'Oise (95)**.

> Les mots-clés ci-dessous viennent de l'analyse des intentions de recherche locales. Leurs **volumes ne sont pas mesurés** : les vérifier dans Google Keyword Planner (compte Google Ads gratuit) puis, après 2-3 mois, avec les vraies requêtes de Search Console.

## 1. Mots-clés par page

| Page | Mot-clé principal | Mots-clés secondaires |
|---|---|---|
| Accueil `/` | plombier Val d'Oise | plombier 95, plombier urgence, plombier 24h/24, dépannage plomberie |
| `/services/plomberie-urgence` | plombier urgence Val d'Oise | fuite d'eau, dégât des eaux, réparation fuite, plombier 24h/24 95 |
| `/services/chauffage-chauffe-eau` | dépannage chauffe-eau Val d'Oise | ballon d'eau chaude en panne, plus d'eau chaude, groupe de sécurité qui fuit, radiateur froid |
| `/services/canalisation-debouchage` | débouchage WC Val d'Oise | WC bouché, évier bouché, débouchage canalisation, hydrocurage |
| `/services/salle-de-bain` | plombier salle de bain 95 | pose WC suspendu, remplacement WC, installation douche, baignoire par douche |
| `/zones` | plombier + nom de commune | plombier Cergy, plombier Pontoise, plombier Argenteuil, plombier Sarcelles… |

Règle : **un mot-clé principal par page**, placé dans le `<title>`, le H1, la meta description et le premier paragraphe. Pas de répétition artificielle : Google sanctionne le bourrage de mots-clés.

## 2. Déjà fait ✅

- [x] Title et meta description propres à chaque page, avec la zone et la promesse
- [x] H1 avec le mot-clé principal sur chaque page service (ex. « Débouchage WC et canalisation dans le Val d'Oise »)
- [x] Mots-clés centralisés dans `src/data/content.js` (`siteKeywords`, `keywords` par service)
- [x] Balise `meta keywords`, ajoutée par principe : Google l'ignore, Bing très peu
- [x] Données structurées Schema.org `Plumber` : zone, communes, horaires 24/7, services
- [x] Balises `geo.*`, Open Graph et image de partage 1200×630
- [x] **Une seule zone et une seule adresse partout**, sans contradiction entre `geo`, Schema.org et les textes
- [x] `sitemap.xml` et `robots.txt` générés au build ; l'espace privé est exclu (`noindex` + `Disallow`)
- [x] URL lisibles (`/services/canalisation-debouchage`), une URL canonique par page
- [x] Site mobile-friendly, vérifié de 320 à 768 px, avec un appel en un geste
- [x] HTTPS, en-têtes de sécurité, pages légales complètes
- [x] Contenus modifiables par le SUPER_ADMIN : la mise à jour réécrit aussi les balises SEO d'`index.html`

## 3. À faire, par priorité

### Priorité 1 — sans ça, pas de SEO local
- [ ] **Fiche Google Business Profile** de Christophe : catégorie « Plombier », zone desservie, horaires 24/7, photos réelles, lien vers le site. C'est le levier n°1 du pack local.
- [ ] **Remplir toutes les infos** de l'onglet « Contenus du site » : téléphone, adresse, SIRET… Le nom, l'adresse et le téléphone doivent être **identiques** sur le site, la fiche Google et les annuaires.
- [ ] **Google Search Console** : valider le domaine, envoyer `sitemap.xml`, surveiller l'indexation.
- [ ] **Avis Google réels** : demander un avis après chaque intervention (lien court ou QR code sur la facture), puis renseigner le lien dans « Contenus ». La section Avis s'affiche alors.

### Priorité 2 — technique
- [ ] **Pré-rendu des pages (SSG)**. Aujourd'hui, le site est une application React (SPA) : chaque page est construite dans le navigateur à partir du même `index.html`. Google sait exécuter le JavaScript, mais avec du retard et sans garantie. Générer un HTML complet par page au build (ex. `vite-plugin-ssg` ou un script de pré-rendu) donnerait à chaque page son propre `<title>`, sa description et son texte dès le premier octet. **C'est le chantier technique le plus rentable.**
- [ ] Polices auto-hébergées (`public/fonts/`) pour un meilleur LCP (Core Web Vitals).
- [ ] Mesurer avec PageSpeed Insights (objectif : 90+ sur mobile).
- [ ] Ajouter les données structurées `BreadcrumbList` (fil d'Ariane) sur les pages service.

### Priorité 3 — contenu et notoriété
- [ ] **Pages communes** pour les 5 à 8 villes principales (Cergy, Pontoise, Argenteuil, Sarcelles…), chacune avec un **contenu vraiment différent** : quartiers, délai, types d'interventions fréquentes. Des pages copiées-collées en changeant juste le nom de la ville sont vues comme des « pages satellites » et pénalisées.
- [ ] Annuaires locaux avec le nom, l'adresse et le téléphone identiques : PagesJaunes, Yelp, Bing Places, Apple Plans, Mappy, annuaires des artisans du 95.
- [ ] Liens entrants locaux : fournisseurs, partenaires (électricien, chauffagiste), associations de quartier.
- [ ] Section « Conseils » (2 articles par mois) : « Que faire en cas de fuite d'eau ? », « Ballon d'eau chaude qui fuit : causes », « WC bouché : les gestes avant d'appeler ». Ces articles captent les recherches informatives et renvoient vers les services.
- [ ] Photos réelles d'interventions (avec l'accord des clients), avec un texte `alt` descriptif.

### Priorité 4 — suivi
- [ ] Suivi des conversions (clics « Appeler » et « WhatsApp », envois du formulaire), avec Google Ads ou un outil respectueux du RGPD.
- [ ] Bilan mensuel dans Search Console : requêtes, positions, pages qui progressent.

## 4. Où modifier quoi

| Je veux changer… | Où |
|---|---|
| Téléphone, adresse, SIRET, FAQ, communes | Espace → onglet « Contenus du site » (SUPER_ADMIN) |
| Mots-clés, titres SEO, textes des services | `src/data/content.js` (code, GitHub) |
| Title et description de l'accueil | `src/config/head.js` |
| Pages, URL, structure | code (GitHub) |
