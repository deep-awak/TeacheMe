# TeachMe — guide de développement et d’architecture

TeachMe est une plateforme pédagogique de l’ONG **Les Enfants du Soleil Madagascar**. Elle regroupe les comptes élèves, les classes, les actualités, les quiz et concours, les événements, les élections de délégués, les sessions Live, les ressources et le suivi scolaire.

> Les comptes et raccourcis décrits dans ce document sont réservés au développement local. N’utilisez pas les mots de passe de démonstration en production.

## Sommaire

- [Démarrage local](#démarrage-local)
- [Démonstration ONG](#démonstration-ong)
- [Profil, notes et badges](#profil-notes-et-badges)
- [Architecture](#architecture)
- [Inscription et authentification](#inscription-et-authentification)
- [Données et stockage](#données-et-stockage)
- [API et temps réel](#api-et-temps-réel)
- [Configuration](#configuration)
- [Commandes et tests](#commandes-et-tests)

## Démarrage local

Prérequis : Node.js, npm et PostgreSQL en local.

1. Préparez l’environnement backend :

   ```bash
   cp apps/backend/.env.example apps/backend/.env
   ```

   Modifiez `DATABASE_URL` dans `apps/backend/.env` pour pointer vers votre base PostgreSQL locale.

2. Générez le client Prisma et créez/mettez à jour les tables :

   ```bash
   npm run db:generate
   npm run db:push
   ```

3. Créez les données de présentation :

   ```bash
   npm run demo:seed
   ```

   Le seed est idempotent et refuse les bases hors localhost ainsi que l’environnement `production`.

4. Démarrez les deux applications :

   ```bash
   npm run dev
   ```

   Ouvrez [http://localhost:5173](http://localhost:5173). Vite écoute sur toutes les interfaces réseau et affiche aussi l’adresse LAN disponible.

## Démonstration ONG

### Comptes locaux

| Profil | Identifiant | Mot de passe |
|---|---|---|
| Superadmin ONG | `demo.admin` | `TeachMe_Admin!2026` |
| Élève CM2 | `demo.cm2` | `TeachMe_Eleve!2026` |
| Élève 3e | `demo.3e` | `TeachMe_Eleve!2026` |
| Élève Terminale | `demo.terminale` | `TeachMe_Eleve!2026` |
| Comptes de groupe | `demo.etudiant0001` à `demo.etudiant1000` | `TeachMe_Eleve!2026` |

Le seed ajoute notamment une salle Live immédiatement accessible, des classes et groupes, des actualités, un quiz, un concours, des événements et des bulletins scolaires fictifs chiffrés pour les élèves de la salle Live. Ces bulletins de démonstration sont explicitement consentis pour l’affichage de leurs résumés dans le profil.

### Scénario suggéré

1. Connectez trois comptes dans trois profils de navigateur isolés (par exemple Chrome normal, Chrome privé et Firefox) sur `http://localhost:5173`.
2. Connectez `demo.admin` dans un navigateur et deux comptes `demo.etudiant...` sélectionnés pour la salle dans les autres. Le seed affiche la liste exacte des élèves autorisés après **Salle Live immédiate**.
3. Avec le superadmin, ouvrez **Sessions**, puis **Salle Live de test — bienvenue !**. Les élèves sélectionnés rejoignent la même salle. Autorisez caméra et micro si le navigateur le demande.
4. Dans **Administration ONG**, utilisez le panneau **Commandes de démonstration** pour relancer immédiatement le tirage et démarrer une session ayant des inscrits. Le raccourci ne fabrique pas d’inscriptions : les élèves doivent d’abord s’inscrire.
5. Dans le fil de classe, les élèves peuvent répondre au quiz, tenter le concours, s’inscrire à un événement et voter pour leur délégué. Revenez au panneau admin pour clôturer une urne après les vrais votes. Le résultat et le badge de délégué sont produits à partir des votes enregistrés.
6. Dans **Mon profil**, consultez les moyennes et les notes par matière des bulletins de démonstration ainsi que les badges obtenus.

Les commandes accélérées ne sont activées que lorsque le backend est en `development` **et** que `DATABASE_URL` vise `localhost`, `127.0.0.1` ou `::1`. Elles ne sont pas disponibles en production. La clôture anticipée d’une urne compte les votes déjà déposés ; elle ne crée pas de faux bulletins.

### Test vidéo depuis un autre appareil

Sur le même ordinateur, `localhost` est une origine sécurisée pour la caméra et le micro. Depuis un téléphone ou un autre ordinateur, une adresse IP servie en HTTP ne permet généralement pas l’accès caméra/micro. Configurez un certificat local de confiance, par exemple avec `mkcert` :

```bash
mkcert -install
mkdir -p apps/frontend/certs
mkcert -cert-file apps/frontend/certs/lan.pem -key-file apps/frontend/certs/lan-key.pem localhost 127.0.0.1 192.168.1.20
VITE_DEV_HTTPS_CERT=certs/lan.pem VITE_DEV_HTTPS_KEY=certs/lan-key.pem npm run dev
```

Remplacez `192.168.1.20` par l’adresse LAN de l’ordinateur. Les chemins des certificats sont relatifs à `apps/frontend`; `apps/frontend/certs/` est ignoré par Git. Il faut approuver l’autorité du certificat sur chaque appareil utilisé.

## Profil, notes et badges

Le profil montre l’évolution des moyennes générales par période, les notes par matière du dernier bulletin autorisé et les badges du compte connecté. Le graphique est construit avec les résultats enregistrés dans les bulletins ; il n’existe pas actuellement de module séparé de saisie d’examens.

Les bulletins complets restent chiffrés avec AES-256-GCM et leur déchiffrement complet reste réservé au superadmin, avec journalisation des accès. Au dépôt d’un bulletin, le bénéficiaire peut donner séparément son accord pour que **son propre profil** affiche uniquement sa moyenne et ses notes par matière. L’établissement, l’appréciation et le bulletin complet ne sont pas renvoyés par l’API du profil. Les bulletins antérieurs à cette autorisation ne sont pas inclus dans le graphique.

Badges automatiques :

- **Quiz** : première bonne réponse à un quiz.
- **Concours** : première bonne réponse enregistrée pour un concours à choix multiples ; une seule personne gagne ce badge par concours.
- **Événement** : inscription à une rencontre publiée. Le badge indique une inscription, pas une présence physique vérifiée.
- **Vie de classe** : élection comme délégué après clôture du scrutin.

## Architecture

### Organisation du dépôt

```text
apps/
  frontend/
    src/
      App.tsx
      context/                 # état global : compte, navigation, sessions Live
      features/
        admin/                 # comptes ONG, publications, commandes de démo
        bulletins/             # dépôt chiffré, lecture superadmin et journal
        community/             # actualités, quiz, événements, groupes et votes
        courses/               # catalogue et lecture des cours
        dashboard/
        library/               # ressources et dossiers privés
        live/                  # salle plein écran, chat et WebRTC
        profile/               # profil, notes autorisées et badges
        sessions/              # planification, inscription, tirage et avis
      lib/httpClient.ts        # client HTTP typé
      shared/schemas.ts       # contrats Zod et types partagés frontend/backend
    vite.config.ts
  backend/
    prisma/schema.prisma
    server.ts                  # Express, Socket.IO et cycle des sessions
    seedDemoData.ts
    server/
      compose.ts               # composition des dépendances
      config.ts                # validation de l’environnement
      routes/apiRouter.ts      # routes HTTP, validation et middleware
      services/teachmeService.ts
      store/
        jsonStore.ts           # types du domaine, groupes et état initial
        prismaStore.ts         # transactions PostgreSQL et persistance JSON
      security/                # mots de passe, tokens et chiffrement
      storage/fileStorage.ts   # fichiers locaux
      live/signaling.ts        # autorisation des salles et signalisation temps réel
README.md
package.json
```

Les deux applications sont des workspaces npm. Les schémas et types partagés sont définis dans `apps/frontend/src/shared/schemas.ts` et importés aussi par le backend.

### Frontend

- React et TypeScript, servi en développement par Vite.
- `App.tsx` choisit l’écran selon l’utilisateur et l’onglet actif.
- `AppContext.tsx` fournit le compte connecté, la navigation, les notifications et l’ouverture de la salle Live.
- Chaque domaine d’interface est isolé dans `src/features/`.
- `lib/httpClient.ts` envoie les requêtes vers `/api`, conserve les cookies avec `credentials: include` et convertit les erreurs HTTP en `HttpApiError`.
- Vite relaie `/api` et `/socket.io` vers le backend.

### Backend

- `server.ts` démarre Express et Socket.IO, installe les middlewares JSON/cookies et lance la vérification périodique des horaires de session.
- `server/compose.ts` construit le store PostgreSQL, le service de domaine, l’envoi d’email, le stockage des fichiers, le chiffrement et les tokens.
- `server/routes/apiRouter.ts` applique authentification, limites de débit, validation Zod, upload et traduction centralisée des erreurs.
- `server/services/teachmeService.ts` porte les règles de compte, classe, quiz, événements, bulletins, votes, badges et sessions. Les routes délèguent la logique métier à ce service.
- `server/live/signaling.ts` vérifie le cookie de session, l’état de la salle et le droit de rejoindre avant de relayer les messages WebRTC, le chat et les mises à jour des participants.

### Inscription et authentification

Il existe deux parcours d’inscription :

1. **Étudiant externe** : le frontend charge les classes via `GET /api/classes`, puis envoie `POST /api/auth/register`. Le backend valide le formulaire avec `RegisterSchema`, vérifie l’unicité de l’identifiant et de l’email, vérifie la classe, hache le mot de passe avec scrypt, crée le compte actif et l’affecte à un groupe. La réponse ouvre une session.
2. **Bénéficiaire créé par l’ONG** : un superadmin appelle `POST /api/admin/beneficiaries`. Le compte est en attente ; le backend stocke le hash du jeton de vérification, envoie un lien de 24 heures par SMTP et ne stocke pas le jeton en clair. `POST /api/auth/verify-email` vérifie le jeton, enregistre le mot de passe choisi, active le compte et ouvre une session.

La connexion utilise `POST /api/auth/login`. Le token signé est placé dans un cookie `teachme_session` `HttpOnly`, `SameSite=Lax` et `Secure` en HTTPS/production. `GET /api/auth/me` restaure le compte au chargement ; `POST /api/auth/logout` efface le cookie. Les routes privées passent par `requireAuth`. Les routes d’authentification, d’inscription, de propositions d’événements et d’écriture communautaire ont des limites de débit.

### Données et stockage

Le schéma Prisma est [apps/backend/prisma/schema.prisma](/home/mahery/Documents/projet/TeacheMe/apps/backend/prisma/schema.prisma). Il contient des modèles relationnels historiques ainsi que `TeachMeState`. **Dans le code applicatif actuel, la source de vérité métier est le JSON `payload` de la ligne `teachme_state`**, et non toutes les tables historiques du schéma.

`server/store/jsonStore.ts` décrit l’état métier : utilisateurs, classes, cours, ressources, dossiers, sessions, avis, bulletins chiffrés, audit des bulletins, propositions et actualités, groupes de classe, publications globales, élections et badges. `prismaStore.ts` lit et écrit cet état dans PostgreSQL. Chaque mise à jour est sérialisée et exécutée dans une transaction qui verrouille la ligne `teachme_state` (`SELECT ... FOR UPDATE`). Les comptes sont également synchronisés dans la table Prisma `users` pour l’unicité et l’indexation.

Les fichiers téléversés sont placés sous `STORAGE_LOCAL_DIR`; seul leur identifiant de stockage est gardé dans l’état métier. Les extensions acceptées sont vérifiées à partir du contenu et du type de document.

### Règles des principales fonctionnalités

- **Classes et groupes** : affectation des élèves à des groupes de 25 maximum ; les élections de délégué sont rattachées à ces groupes.
- **Actualités** : publications admin visibles par les élèves, réactions/commentaires, quiz à réponse unique, concours à choix multiples, inscriptions aux événements et fil de groupe.
- **Concours** : une bonne réponse gagne le badge si elle est la première enregistrée par le backend.
- **Élections** : votes secrets, un vote par membre ; les résultats ne sont publiés qu’à la clôture. Les raccourcis de clôture sont réservés au mode démo local.
- **Sessions Live** : l’animateur choisit les classes cibles et les horaires ; seules les classes ciblées peuvent s’inscrire. Le tirage automatique intervient cinq minutes avant le début et les identités des participants ne sont visibles qu’à partir de cette échéance. Le cycle serveur met ensuite la session en direct puis la termine à l’heure prévue.
- **Salle Live** : la salle WebRTC authentifie chaque connexion Socket.IO et exige que la session soit dans sa plage horaire. L’animateur, le superadmin et les élèves sélectionnés peuvent entrer. Tous les participants actifs peuvent envoyer des messages ; le partage d’écran est limité à l’animateur ou aux élèves autorisés.
- **Bulletins** : chiffrés avec AES-256-GCM avant écriture ; le déchiffrement complet est réservé au superadmin et crée une entrée d’audit. Un résumé chiffré par bulletin n’est envoyé au profil de son propriétaire qu’après consentement spécifique.

## API et temps réel

Toutes les routes HTTP sont préfixées par `/api`. Les routes privées utilisent le cookie de session.

| Domaine | Routes principales |
|---|---|
| Santé et classes | `GET /sante`, `GET /classes` |
| Inscription | `POST /auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/login`, `/auth/logout`, `GET /auth/me` |
| Profil | `PUT /profile`, `GET /profile/learning` |
| Communauté | `GET /community`, création de publications/commentaires, réactions, votes, réponses quiz/concours, inscription aux événements |
| Administration | comptes, statut, classes, actualités et publication des propositions d’événements |
| Démo locale | `GET /admin/demo`, lancement immédiat d’un tirage/session, clôture immédiate d’une urne |
| Cours | `GET /courses/public`, `GET /courses`, `POST /courses` |
| Bibliothèque | liste, dépôt, partage, téléchargement, déplacement en dossier et suppression |
| Sessions | `GET/POST /sessions`, inscription, tirage normal, annulation et avis |
| Bulletins | liste des résumés, dépôt, déchiffrement superadmin et audit |

Socket.IO écoute sur `/socket.io`. Une connexion doit présenter le cookie TeachMe. `session:join` contrôle l’horaire, la sélection et la classe ; une fois dans la salle, Socket.IO relaie la signalisation WebRTC (offres, réponses, candidats ICE), les messages, les changements de caméra/micro/partage et les départs. Le chat est disponible pour tous les membres actifs de la salle.

## Configuration

Le fichier modèle est `apps/backend/.env.example` :

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | URL PostgreSQL |
| `PORT` | Port API (défaut 3000) |
| `NODE_ENV` | `development`, `test` ou `production` |
| `APP_URL` | Origine du frontend et base du lien email |
| `SESSION_SECRET` | Secret des cookies signés ; obligatoire et long en production |
| `BULLETIN_ENCRYPTION_KEY` | Clé AES-256 encodée en base64, 32 octets ; obligatoire en production |
| `STORAGE_LOCAL_DIR` | Dossier des fichiers téléversés |
| `MAX_UPLOAD_MB` | Taille maximale d’un transfert |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Envoi des vérifications email |
| `VITE_DEV_HTTPS_CERT`, `VITE_DEV_HTTPS_KEY` | Certificat et clé HTTPS Vite, chemins relatifs à `apps/frontend` |

En production, `SESSION_SECRET`, `BULLETIN_ENCRYPTION_KEY`, la configuration email et une `APP_URL` HTTPS sont exigés. La clé locale de développement est déterministe pour garder les bulletins de test déchiffrables après redémarrage ; elle ne doit pas servir en production.

## Commandes et tests

Depuis la racine :

```bash
npm run dev          # backend et frontend
npm run dev:backend
npm run dev:frontend
npm run lint         # vérification TypeScript des deux workspaces
npm run build        # build frontend et vérification backend
npm run db:generate  # génération Prisma
npm run db:push      # synchronisation du schéma PostgreSQL
npm run db:studio    # Prisma Studio
npm run demo:seed    # données locales de démonstration
```

Tests backend ciblés :

```bash
node --import tsx --test apps/backend/server/services/teachmeService.community.test.ts apps/backend/server/services/teachmeService.sessions.test.ts
```
