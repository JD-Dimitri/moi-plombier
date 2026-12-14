# www.moi-plombier.fr

Site vitrine de **MOI PLOMBIER** (Christophe [NOM]). Il reprend la structure de mon-plombier.fr avec un thème « secours » jaune et rouge.
Réalisé par **j3ds** — [www.j3ds.fr](https://www.j3ds.fr) — contact@j3ds.fr.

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
2. Envoyer `server/` **hors de `public_html`**, par exemple dans `~/moi-plombier-api/`, avec `index.js`, `auth.js`, `admin.js`, `package.json`, `.env.example` **et le dossier `shared/`**. Ce dossier est généré par `npm run build` : il contient les modules communs au site et au serveur.
3. Dans cPanel, ouvrir **Setup Node.js App** et créer l'application :
   - Application root : `moi-plombier-api`
   - Application URL : `www.moi-plombier.fr/api`
   - Startup file : `index.js`
   - Lancer ensuite « Run NPM Install », puis « Start ».
4. Créer `~/moi-plombier-api/.env` à partir de `.env.example`, avec la boîte `contact@moi-plombier.fr` créée dans cPanel, puis redémarrer l'app.
5. La base `data/moi-plombier.db` se crée au premier démarrage.

Le serveur accepte `/api/contact` comme `/contact`, selon la façon dont cPanel monte l'application.
Pour vérifier : `https://www.moi-plombier.fr/api/health` doit renvoyer `{"ok":true,"mail":true}`.

## 5. Espace connecté (privé)

Adresse : `/espace`, avec un lien « Espace artisan » dans le pied de page. Ces pages ne sont pas indexées (`noindex` + `robots.txt`).

| Rôle | Compte (`server/.env`) | Peut… |
|---|---|---|
| **ARTISAN** | `ADMIN_EMAIL` (Christophe) | lire les demandes, **répondre aux clients par email**, les marquer traitées ou les supprimer, changer son mot de passe |
| **SUPER_ADMIN** | `SUPER_ADMIN_EMAIL` (j3ds) | tout ce que fait l'artisan, plus modifier les **contenus du site** (téléphone, adresse, SIRET, assurance, délai, paiements, communes, FAQ, liens Google, ID Google Ads) et gérer les **comptes** (créer un ARTISAN, désactiver, déconnecter, supprimer) |

- **Premier accès** : les deux comptes sont créés au démarrage **sans mot de passe**. Pour le définir, cliquer sur « Mot de passe oublié ? ». Un code `XXXX-XXXX-XXXX-XXXX` arrive par email ; on saisit ensuite le code, le mot de passe et sa confirmation.
- **Réponses aux clients** :
  - envoyées depuis `MAIL_FROM` avec `Reply-To` = `MAIL_TO`, donc la réponse du client arrive dans la boîte de l'artisan ;
  - l'email reprend « Bonjour {nom}, », la signature et le rappel de la demande ;
  - la demande passe en « traitée » et la réponse s'ajoute à l'historique ;
  - un client qui n'a pas laissé d'email se contacte par téléphone ou WhatsApp.
- **Contenus** :
  - enregistrés en base et appliqués tout de suite ;
  - `INDEX_HTML_PATH` permet au serveur de **réécrire les balises SEO et Schema.org d'`index.html`** sans rebuild ;
  - seuls les champs listés dans `src/config/overrides.js` sont modifiables : la structure, les pages et la marque restent dans le code (GitHub) ;
  - un champ vidé reprend la valeur du code.
- **Connexion en deux étapes (double authentification)** :
  1. L'utilisateur saisit son email et son mot de passe. Aucune session n'est encore ouverte.
  2. Un code aléatoire de 16 caractères `XXXX-XXXX-XXXX-XXXX` est envoyé par **email, SMS ou les deux**, selon le choix fait dans l'onglet « Mot de passe ». Il mélange majuscules, minuscules et chiffres (ex. `XE53-K2eE-X5xc-Cbe8`), sans les caractères qui se confondent, et il est **sensible à la casse**. Il est valable 10 min, à usage unique, avec 5 essais et 2 renvois au maximum.
  3. Le bon code ouvre la session.
- **« Êtes-vous un humain ? »** : à partir du **3e mot de passe erroné**, que ce soit sur un même compte ou depuis une même adresse IP, il faut aussi réussir un CAPTCHA visuel : sélectionner les TROIS formes demandées sur une image brouillée.
  - Le CAPTCHA est généré par le site lui-même, sans service externe, donc sans traceur.
  - La réponse est signée par le serveur et valable 5 min ; chaque image ne permet qu'un seul essai.
  - L'encadré « Mot de passe oublié ? Réinitialiser » apparaît en même temps.
  - Au 5e échec, le compte est bloqué 15 min.
- **Mot de passe oublié** :
  1. Un code de vérification (même format) est envoyé par **SMS ou email**, au choix.
  2. L'utilisateur saisit le code, le mot de passe et sa confirmation.
  3. L'écran **« Mot de passe validé »** s'affiche avec le bouton « Vous reconnecter ».
  - La réinitialisation lève le blocage et le CAPTCHA, et ferme toutes les sessions.
- **SMS** : ils passent par le fournisseur Brevo (`SMS_PROVIDER=brevo`, `BREVO_API_KEY`, `SMS_SENDER` dans `.env`, crédits SMS à acheter chez Brevo).
  - Les textes ne contiennent pas de « STOP », pour rester des SMS transactionnels.
  - Sans fournisseur configuré ou en cas de panne, les codes partent automatiquement par email.
- **Sécurité** :
  - mots de passe hachés avec scrypt ;
  - session dans un cookie `HttpOnly` / `Secure` / `SameSite=Strict`, valable 12 h, avec contrôle d'origine ;
  - compte bloqué 15 min après 5 échecs de connexion ;
  - code valable 15 min, à usage unique, 5 essais au maximum, 3 envois au maximum par heure ;
  - un compte désactivé est déconnecté partout.
- **En local**, mettre `SITE_ORIGIN=http://localhost:5173`, `COOKIE_SECURE=false` et laisser `INDEX_HTML_PATH` vide dans `server/.env`.
- **Tests** : `npm test` (Node 22+) lance 66 tests sur l'authentification (double authentification, CAPTCHA, SMS, réinitialisation) et 36 sur les demandes, les réponses, les contenus et les comptes.

**SEO** : voir [SEO.md](SEO.md), qui contient les mots-clés par page, ce qui est fait et ce qui reste à faire.

## 6. Tests après mise en ligne

- [ ] Envoyer un formulaire « TEST + date » : la demande doit être enregistrée **et** l'email reçu (vérifier les spams)
- [ ] `/.env`, `/.git/config`, `/data/moi-plombier.db`, `/server/index.js` doivent répondre **403 ou 404**. Tester avec `curl -I` : avec le routage SPA, voir la page s'afficher ne prouve rien.
- [ ] `http://moi-plombier.fr` doit rediriger en 301 vers `https://www.moi-plombier.fr`
- [ ] En-têtes de sécurité présents : `curl -I https://www.moi-plombier.fr`
- [ ] Sur mobile : vérifier la barre d'appel, le menu, le formulaire et les liens `tel:` et WhatsApp
- [ ] Déclarer `sitemap.xml` dans Google Search Console, puis lier la fiche Google Business
- [ ] Espace : définir les mots de passe ARTISAN et SUPER_ADMIN via « Mot de passe oublié », se connecter avec le code reçu par email, puis par SMS après avoir enregistré un mobile dans l'onglet « Mot de passe », répondre à une demande « TEST », modifier un contenu puis vérifier le code source de la page (Schema.org à jour)
- [ ] Sécurité : 3 mauvais mots de passe → le CAPTCHA s'affiche ; réinitialisation par SMS → « Mot de passe validé » → reconnexion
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
