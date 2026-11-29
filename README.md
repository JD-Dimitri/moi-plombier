# www.moi-plombier.fr

Site vitrine de **MOI PLOMBIER** (Christophe [NOM]). Il reprend la structure de mon-plombier.fr avec un thème « secours » jaune et rouge.
Réalisé par **j3ds**, damourdimitri@hotmail.com.

## 1. Remplir les infos de l'entreprise

**Un seul fichier à modifier : `src/config/site.js`.**
Toute valeur qui commence par `[` est à remplacer. En dev, la console liste les champs encore vides.

Ce fichier alimente aussi, au moment du build :

- les balises `<head>` d'`index.html` (title, meta, Open Graph, `geo.*`, Schema.org `Plumber`), via le plugin de `vite.config.js` et `src/config/head.js`
- `sitemap.xml` et `robots.txt`, générés dans `dist/`

La liste des communes, les textes des services et la FAQ sont dans `src/data/content.js`. **La liste des communes est provisoire** : principales communes du 95, à confirmer avec Christophe.

Pour les avis, `site.reviews`, `googleReviewsUrl` et `googleBusinessUrl` restent vides tant qu'il n'y a pas de vrais avis. La section est alors masquée.

Pour la publicité, renseigner `googleAdsId` (`AW-…`) charge le tag Google. Laisser vide, rien n'est chargé.

## 2. Polices (à ajouter une fois)

Les polices sont hébergées sur le serveur, sans Google Fonts, pour respecter le RGPD. Il faut déposer ces fichiers dans `public/fonts/` :

```
barlow-condensed-700.woff2   barlow-condensed-800.woff2
inter-400.woff2              inter-600.woff2              inter-700.woff2
```

Les woff2 se téléchargent sur https://gwfh.mranftl.com (« google-webfonts-helper »), sous-ensemble *latin*.
Tant qu'ils manquent, le site s'affiche avec les polices système de secours.

## 3. Développement

```bash
npm install
cd server && npm install && cp .env.example .env && cd ..
npm run server      # API sur :3001
npm run dev         # site sur :5173 (proxy /api -> :3001)
```

## 4. Déploiement o2switch

1. Lancer `npm run build`, puis envoyer **le contenu** de `dist/` dans `public_html/`. Le `.htaccess` est inclus.
2. Envoyer `server/` **hors de `public_html`**, par exemple dans `~/moi-plombier-api/`, avec `index.js`, `package.json` et `.env.example`.
3. Dans cPanel, ouvrir **Setup Node.js App** et créer l'application :
   - Application root : `moi-plombier-api`
   - Application URL : `www.moi-plombier.fr/api`
   - Startup file : `index.js`
   - Lancer ensuite « Run NPM Install », puis « Start ».
4. Créer `~/moi-plombier-api/.env` à partir de `.env.example`, avec la boîte `contact@moi-plombier.fr` créée dans cPanel, puis redémarrer l'app.
5. La base `data/moi-plombier.db` se crée au premier démarrage.

Le serveur accepte `/api/contact` comme `/contact`, selon la façon dont cPanel monte l'application.
Pour vérifier : `https://www.moi-plombier.fr/api/health` doit renvoyer `{"ok":true,"mail":true}`.

## 5. Espace artisan (privé)

Adresse : `/espace`, avec un lien « Espace artisan » dans le pied de page. Ces pages ne sont pas indexées (`noindex` + `robots.txt`).

- **Premier accès** : le compte `ADMIN_EMAIL` (dans `.env`) est créé au démarrage du serveur, **sans mot de passe**. Pour le définir, cliquer sur « Mot de passe oublié ? ». Un code `XXXX-XXXX-XXXX-XXXX` arrive par email ; on saisit ensuite le code, le mot de passe et sa confirmation.
- **Tableau de bord** : affiche les demandes reçues par le formulaire, avec les actions appeler, répondre par email, marquer traitée et supprimer. On y modifie aussi son mot de passe : actuel, nouveau et confirmation.
- **Sécurité** :
  - mots de passe hachés avec scrypt ;
  - session dans un cookie `HttpOnly` / `Secure` / `SameSite=Strict`, valable 12 h ;
  - compte bloqué 15 min après 5 échecs de connexion ;
  - code valable 15 min, à usage unique, 5 essais au maximum, 3 envois au maximum par heure ;
  - après une réinitialisation, toutes les sessions sont fermées.
- **En local**, mettre `SITE_ORIGIN=http://localhost:5173` et `COOKIE_SECURE=false` dans `server/.env`.
- **Tests** : `node server/auth.test.mjs` (Node 22+) lance 26 tests sur la connexion, les codes et les blocages.

## 6. Tests après mise en ligne

- [ ] Envoyer un formulaire « TEST + date » : la demande doit être enregistrée **et** l'email reçu (vérifier les spams)
- [ ] `/.env`, `/.git/config`, `/data/moi-plombier.db`, `/server/index.js` doivent répondre **403 ou 404**. Tester avec `curl -I` : avec le routage SPA, voir la page s'afficher ne prouve rien.
- [ ] `http://moi-plombier.fr` doit rediriger en 301 vers `https://www.moi-plombier.fr`
- [ ] En-têtes de sécurité présents : `curl -I https://www.moi-plombier.fr`
- [ ] Sur mobile : vérifier la barre d'appel, le menu, le formulaire et les liens `tel:` et WhatsApp
- [ ] Déclarer `sitemap.xml` dans Google Search Console, puis lier la fiche Google Business
- [ ] Espace artisan : définir le mot de passe via « Mot de passe oublié » (code reçu par email), se connecter, se déconnecter
- [ ] Contrôler les données structurées sur https://search.google.com/test/rich-results

## Arborescence

```
index.html            gabarit (head injecté depuis site.js)
vite.config.js        plugin SEO + proxy /api
public/               .htaccess, favicon, icônes, og-image, manifest, fonts/
src/config/site.js    ← TOUTES les infos entreprise
src/config/head.js    meta / Schema.org / sitemap / robots
src/data/content.js   services, étapes, zones, FAQ
src/router.jsx        mini-routeur SPA (sans dépendance)
src/components/       Header, Footer, MobileCallBar, ContactForm, Sections, Icon, Logo, Seo…
src/pages/            Home, Services (index + détail), Zones, Contact, Legal, NotFound
server/               API Express + SQLite + nodemailer (HORS public_html)
```
