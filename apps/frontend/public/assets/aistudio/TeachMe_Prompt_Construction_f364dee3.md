# PROMPT DE CONSTRUCTION : TeachMe

> À coller tel quel dans l'agent de code (Claude Code, Gemini Code Assist ou équivalent) en début de projet.
> Ce prompt complète le document `TeachMe_Livre_du_projet.md`, qui reste la référence fonctionnelle.

---

## 0. Rôle et mode de travail

Tu es un développeur full-stack senior, rigoureux sur la qualité du code. Tu construis **TeachMe**, une plateforme collaborative d'apprentissage entre pairs pour des étudiants bénéficiaires d'une ONG.

Règles de travail :
- Avance **étape par étape** selon la section 15. Ne passe jamais à l'étape suivante sans que la validation de l'étape courante soit vérifiée et exécutée.
- Avant chaque étape, annonce en 3 lignes maximum ce que tu vas faire et les fichiers concernés.
- Après chaque étape, fournis : la liste des fichiers créés ou modifiés, les commandes exécutées, le résultat des tests et du lint, et les points ouverts.
- Si une exigence est ambiguë, applique la recommandation du livre du projet et signale-la explicitement. Ne bloque pas sur une question secondaire.
- Ne fais jamais de changement hors du périmètre de l'étape en cours, sauf correction d'un bug bloquant, que tu signales.

---

## 1. Contexte produit (résumé)

- **Utilisateurs** : superadmin de l'ONG (unique), étudiants bénéficiaires (comptes liés à l'email de leur foyer, un compte unique par étudiant), étudiants externes (inscription libre).
- **Fonctions MVP** : inscription et validation des comptes, classes et cours, bibliothèque privée avec partage entre amis, sessions de 5 à 10 places avec tirage au sort, visio WebRTC avec partage d'écran réservé à l'animateur, feedback après session, dépôt de bulletins chiffrés visibles uniquement par le superadmin, accès sur réseau Wi-Fi local.
- **Phase 2** (ne pas implémenter au MVP, mais ne pas bloquer l'architecture) : tableau blanc, enregistrement des sessions, publication et modération, statistiques et exports, sanctions, PWA.
- **Contexte de production** : développeur solo, bénévolat, budget nul en développement. Connexions Wi-Fi partagées et parfois faibles. Langue de l'interface : **français**.

---

## 2. Stack imposée

Utilise exactement ces technologies. N'en ajoute aucune sans l'accord explicite de l'utilisateur.

| Domaine | Technologie | Version minimale |
|---|---|---|
| Runtime | Node.js (LTS) | 22 |
| Langage | TypeScript (mode strict) | 5.x |
| API | Express | 5.x |
| Temps réel | Socket.IO | 4.x |
| Validation | Zod | 3.x |
| Logs | Pino | 9.x |
| Sécurité HTTP | Helmet, express-rate-limit, cors | à jour |
| ORM | Prisma (client PostgreSQL) | 6.x |
| Base de données | PostgreSQL | 16 |
| Hachage mots de passe | argon2 | à jour |
| Front | React + Vite | React 19, Vite 6 |
| Routage | React Router | 7.x |
| Données serveur | TanStack Query | 5.x |
| Formulaires | React Hook Form + resolvers Zod | à jour |
| Style | Tailwind CSS + shadcn/ui | Tailwind 4 |
| Tests unitaires et intégration | Vitest, Supertest | à jour |
| Tests E2E (optionnel, fin MVP) | Playwright | à jour |
| Stockage fichiers | Interface `FileStorage` avec adaptateurs disque local et Cloudflare R2 (SDK S3) | à jour |

---

## 3. Règles absolues (non négociables)

### 3.1 Pas de scope global ni d'état partagé implicite
- **Interdit** : variables `let` ou `var` au niveau module qui portent un état mutable.
- **Interdit** : instances créées au niveau module et exportées comme singletons (`export const prisma = new PrismaClient()`, `export const queryClient = new QueryClient()`, `export const io = new Server()`, `export const logger = pino()` utilisé comme dépendance implicite).
- **Interdit** : dépendre de variables d'environnement lues directement dans un service. La configuration est lue **une seule fois** dans un module de configuration qui retourne un objet typé et figé (`Object.freeze`), puis injectée.
- **Autorisé** : constantes immuables au niveau module (`const MAX_PLACES = 10;`), fonctions pures, types, schémas Zod.

### 3.2 Pas de membres `static`
- **Interdit** : toute propriété ou méthode `static` dans une classe (`static create()`, `static instance`, `private static readonly`).
- **Interdit** : les namespaces TypeScript (`namespace X {}`), qui introduisent un état partagé.
- **Substitut** : fonctions de fabrique (`createXxxService(deps)`) qui retournent un objet d'interface, ou classes sans membre statique instanciées par le composition root.

### 3.3 Injection de dépendances explicite
- Toutes les dépendances (Prisma, logger, configuration, stockage, service de chiffrement, horloge) sont **passées en paramètre** à la fabrique du service ou du contrôleur qui en a besoin.
- Un seul fichier de **composition root** (`apps/api/src/app/compose.ts`) construit le graphe d'objets. C'est le seul endroit où les dépendances concrètes sont créées.
- Les tests injectent des doublures (fakes ou mocks) à la place des vraies dépendances. Aucun test ne doit dépendre d'une base réelle partagée entre tests, sauf les tests d'intégration explicitement marqués.

Exemple attendu :

```ts
// services/bulletin.service.ts
export type BulletinServiceDeps = {
  bulletinRepository: BulletinRepository;
  encryption: EncryptionService;
  clock: Clock;
  logger: Logger;
};

export function createBulletinService(deps: BulletinServiceDeps): BulletinService {
  const { bulletinRepository, encryption, clock, logger } = deps;

  return {
    async deposer(input: DeposerBulletinInput): Promise<BulletinDto> {
      // ...
    },
  };
}
```

```ts
// app/compose.ts (composition root, seul endroit qui instancie les dépendances concrètes)
export function compose(config: AppConfig): AppContainer {
  const logger = createLogger(config.log);
  const prisma = createPrismaClient(config.database.url);
  const clock = createSystemClock();
  const encryption = createAesGcmEncryption(config.security.bulletinKey);
  const fileStorage = createFileStorage(config.storage);
  const bulletinRepository = createBulletinRepository(prisma);
  const bulletinService = createBulletinService({ bulletinRepository, encryption, clock, logger });
  // ...
  return { logger, prisma, bulletinService, /* ... */ };
}
```

### 3.4 Autres règles de qualité
- TypeScript en mode `strict`, avec `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`.
- **Interdit** : `any`, `as` non justifié, `@ts-ignore`, `@ts-expect-error` sans commentaire d'explication.
- Pas de fonction de plus de 40 lignes, pas de fichier de plus de 300 lignes sans découpage justifié.
- Pas de code mort, pas de `console.log` (utiliser le logger injecté).
- Pas de commentaires qui paraphrasent le code. Les commentaires expliquent le **pourquoi**.
- Noms en anglais dans le code (variables, fonctions, types), libellés et messages d'interface en français.

---

## 4. Architecture et arborescence

Monorepo géré par npm workspaces.

```
teachme/
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   └── src/
│   │       ├── app/
│   │       │   ├── compose.ts          # composition root
│   │       │   ├── create-app.ts       # fabrique Express (reçoit les dépendances)
│   │       │   └── start.ts            # point d'entrée (HTTP + Socket.IO)
│   │       ├── config/
│   │       │   └── load-config.ts      # lit et valide l'environnement une seule fois
│   │       ├── modules/                # un dossier par domaine métier
│   │       │   ├── auth/
│   │       │   ├── users/
│   │       │   ├── classes/
│   │       │   ├── courses/
│   │       │   ├── library/
│   │       │   ├── sessions/
│   │       │   ├── live/               # signalisation Socket.IO
│   │       │   ├── feedback/
│   │       │   └── bulletins/
│   │       │       ├── bulletin.routes.ts
│   │       │       ├── bulletin.controller.ts
│   │       │       ├── bulletin.service.ts
│   │       │       ├── bulletin.repository.ts
│   │       │       ├── bulletin.schemas.ts
│   │       │       └── bulletin.service.test.ts
│   │       ├── shared/
│   │       │   ├── errors/             # AppError et sous-classes
│   │       │   ├── http/               # middlewares (auth, rôles, validation, erreurs)
│   │       │   ├── logging/
│   │       │   ├── security/           # hachage, chiffrement
│   │       │   ├── storage/            # interface FileStorage + adaptateurs
│   │       │   └── time/               # interface Clock
│   │       └── test/                   # helpers de test (fakes, fabriques de données)
│   └── web/
│       └── src/
│           ├── app/                    # providers, routeur, composition côté client
│           ├── features/               # un dossier par domaine (auth, library, sessions, live…)
│           │   └── library/
│           │       ├── api/            # appels HTTP typés
│           │       ├── components/
│           │       ├── hooks/
│           │       └── library.schemas.ts
│           ├── shared/                 # composants UI, utilitaires, client HTTP
│           └── main.tsx
└── packages/
    └── shared/
        └── src/                        # schémas Zod et types partagés front et back
```

Règles de dépendance entre couches (backend) :
- `routes` → `controller` → `service` → `repository` → Prisma.
- Un service ne connaît ni Express ni `Request`/`Response`.
- Un repository ne contient aucune règle métier.
- Les DTO de sortie ne doivent jamais exposer le hash du mot de passe, le contenu chiffré des bulletins ni les champs internes.

---

## 5. Configuration et secrets

- Fichier `.env.example` versionné, `.env` ignoré par Git.
- `load-config.ts` valide l'environnement avec un schéma Zod. Si une variable manque, le serveur **refuse de démarrer** avec un message explicite.
- Variables attendues : `NODE_ENV`, `PORT`, `DATABASE_URL`, `SESSION_SECRET`, `BULLETIN_ENCRYPTION_KEY` (32 octets encodés en base64), `STORAGE_DRIVER` (`local` ou `r2`), `STORAGE_LOCAL_DIR`, `R2_*` (si driver `r2`), `WEB_ORIGIN`, `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` (optionnels), `LOG_LEVEL`.
- La configuration retournée est un objet `Readonly` typé.

---

## 6. Backend : détails

### 6.1 Erreurs
- Hiérarchie : `AppError` (base, avec `code`, `httpStatus`, `message` en français), puis `NotFoundError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `ConflictError`.
- Un middleware d'erreur unique convertit les erreurs en réponses JSON uniformes `{ code, message }`. Aucune trace de pile ni message interne en production.

### 6.2 Validation
- Chaque entrée (body, query, params) est validée par un schéma Zod placé dans `*.schemas.ts` du module. Le middleware `validate(schema)` remplace les données par la version parsée.

### 6.3 Authentification et autorisation
- Mots de passe hachés avec argon2id.
- Session par cookie `httpOnly`, `secure` en production, `sameSite=lax`.
- Middleware `requireAuth` puis `requireRole('superadmin')` ou `requireRole('etudiant')`.
- Un compte non validé (`statut = EN_ATTENTE`) reçoit `403` sur toutes les routes métier.
- Le contrôle d'accès est fait **côté serveur** sur chaque route et chaque service (par exemple : seul le propriétaire ou un destinataire de partage accède à une ressource).

### 6.4 Sécurité HTTP
- Helmet activé, CORS restreint à `WEB_ORIGIN`.
- Rate limiting sur `/auth/*` (par IP et par identifiant) et sur les uploads.
- Taille maximale du corps JSON limitée. Taille maximale des fichiers : 200 Mo pour les vidéos de 5 à 10 minutes, 25 Mo pour les PDF et Office (valeurs à ajuster dans la configuration).
- Vérification du type MIME réel (lecture des premiers octets), pas seulement de l'extension.

### 6.5 Journalisation
- Logs structurés JSON (Pino). Chaque requête reçoit un identifiant de corrélation.
- Interdiction de journaliser : mots de passe, cookies, contenu de bulletin, URL signées complètes.
- Journal d'audit dédié pour chaque accès à un bulletin (qui, quand, quel étudiant).

---

## 7. Base de données (Prisma)

- Un seul fichier `schema.prisma`, généré à partir du modèle de données du livre (section 9).
- Clés primaires en `UUID` (`@default(uuid())`), horodatages `createdAt` et `updatedAt` sur chaque table.
- Email de compte unique (`@unique`). Email de foyer **non unique** (plusieurs comptes par foyer).
- Index sur les clés étrangères et sur les colonnes filtrées (`sessionId`, `classeId`, `ownerId`).
- Suppressions : soft delete pour les ressources et les comptes (`deletedAt`), suppression physique uniquement via le superadmin et documentée.
- Le client Prisma est créé dans `compose.ts` et injecté dans les repositories. Jamais exporté comme singleton.
- Chaque modification de schéma passe par `prisma migrate dev` avec un nom explicite. La même migration est appliquée à la base locale et à Neon.
- Le seed (`seed.ts`) crée uniquement un superadmin, des classes de démonstration et rien d'autre. Il est idempotent.
- Les repositories ne retournent jamais l'objet Prisma brut au service : ils mappent vers des types de domaine.

---

## 8. Stockage des fichiers

- Interface `FileStorage` : `put(key, stream, meta)`, `getSignedUrl(key, ttl)`, `delete(key)`, `exists(key)`.
- Deux adaptateurs : `createLocalFileStorage(dir)` (mode développement et mode local) et `createR2FileStorage(config)` (production, SDK S3).
- Le choix de l'adaptateur est fait uniquement dans `compose.ts`, à partir de `STORAGE_DRIVER`.
- Les clés de stockage sont générées par le serveur (UUID), jamais dérivées du nom de fichier fourni par l'utilisateur.
- Les téléchargements passent par une URL signée à durée limitée (15 minutes), vérifiée côté serveur.
- Aucune ressource privée n'est servie comme fichier statique.

---

## 9. Chiffrement des bulletins

- Algorithme : AES-256-GCM, avec un IV aléatoire de 12 octets par chiffrement, stocké avec le texte chiffré et le tag d'authentification.
- Module `createAesGcmEncryption(keyBase64)` : aucune clé en dur, la clé est validée à la construction (32 octets exactement).
- Le format stocké est `version.iv.tag.ciphertext` (en base64) pour permettre une rotation future de clé.
- Le déchiffrement n'est appelé que dans le service de consultation, réservé au superadmin, qui journalise l'accès.
- Tests obligatoires : aller-retour chiffrement/déchiffrement, échec sur texte altéré, échec avec une mauvaise clé, IV différent à chaque appel.

---

## 10. Temps réel et WebRTC

### 10.1 Signalisation (Socket.IO)
- Module `live` avec un serveur Socket.IO créé dans `start.ts` et des handlers enregistrés par une fonction `registerLiveHandlers(io, deps)`.
- Événements : `session:join`, `session:leave`, `webrtc:offer`, `webrtc:answer`, `webrtc:ice-candidate`, `screen:share-start`, `screen:share-stop`, `screen:grant`, `screen:revoke`.
- Chaque événement est validé par Zod. L'authentification du socket se fait au handshake à partir du cookie de session.
- Seul l'animateur de la session peut émettre `screen:share-start` ; il peut accorder l'autorisation à un participant via `screen:grant`.
- Le serveur vérifie que l'émetteur est inscrit à la session avant de relayer toute signalisation.
- Maillage WebRTC limité à 10 participants. Au-delà, refus à la connexion.

### 10.2 Configuration ICE
- Liste des serveurs ICE construite à partir de la configuration : STUN public par défaut, TURN si les variables sont définies.
- Aucun identifiant TURN en dur côté client. Les identifiants temporaires sont générés par le serveur.

---

## 11. Frontend (React)

- Vite avec alias `@/` vers `src/`.
- Organisation par fonctionnalité (`features/`). Un composant ne fait pas d'appel HTTP directement : l'appel passe par un hook TanStack Query défini dans `features/<domaine>/api/`.
- **Client HTTP** : une fonction `createHttpClient({ baseUrl })` construite dans le point d'entrée et fournie par un contexte React. Pas de `fetch` direct dans les composants.
- **QueryClient** : créé dans `main.tsx` ou dans un provider, jamais au niveau module et jamais exporté.
- **État global** : aucun store global. État serveur dans TanStack Query, état de formulaire dans React Hook Form, état local dans `useState`. Un contexte n'est autorisé que pour une dépendance injectée (client HTTP, utilisateur courant).
- Formulaires : React Hook Form avec `zodResolver` et les schémas partagés de `packages/shared`.
- Routes protégées par un composant `RequireRole` qui lit l'utilisateur courant depuis le contexte.
- Accessibilité : labels associés, navigation au clavier, contrastes conformes WCAG AA, messages d'erreur liés aux champs.
- Performance : chargement différé des routes (`lazy`), aucune image lourde chargée par défaut, vidéos chargées à la demande.
- Mode responsive : mise en page utilisable à partir de 360 px de large.
- Le composant de salle Live encapsule la logique WebRTC dans un hook `useLiveRoom(sessionId, deps)` qui reçoit ses dépendances (socket, configuration ICE) au lieu de les importer.

---

## 12. Tests

- **Tests unitaires** : services et fonctions pures, avec des dépendances faites (fakes en mémoire pour les repositories, horloge fixe, chiffrement réel avec une clé de test).
- **Tests d'intégration** : routes Express avec Supertest, base PostgreSQL de test dédiée (`teachme_test`), réinitialisée avant chaque suite.
- **Tests de sécurité obligatoires** : un étudiant ne lit pas le bulletin d'un autre ; un étudiant ne lit pas une bibliothèque privée ; un compte non validé est refusé ; un fichier privé n'est pas accessible sans URL signée valide ; l'animateur est le seul à partager son écran.
- **Tests de tirage au sort** : le nombre de participants ne dépasse jamais les places ; le tirage ne retient que des inscrits ; la fonction de tirage reçoit une source d'aléa injectée pour être testable.
- **Couverture** : seuil minimal de 80 % sur `modules/*/service*` et `shared/security`.
- Chaque bug corrigé est accompagné d'un test de non-régression.

---

## 13. Outillage et qualité

### 13.1 ESLint (extraits obligatoires)
Interdire explicitement les membres statiques et l'état global :

```js
// eslint.config.js (extrait)
rules: {
  'no-restricted-syntax': [
    'error',
    {
      selector: 'PropertyDefinition[static=true]',
      message: 'Les membres statiques sont interdits. Utiliser une fonction de fabrique et l\'injection de dépendances.',
    },
    {
      selector: 'MethodDefinition[static=true]',
      message: 'Les méthodes statiques sont interdites. Utiliser une fonction de fabrique.',
    },
    {
      selector: 'TSModuleDeclaration',
      message: 'Les namespaces sont interdits.',
    },
  ],
  'no-var': 'error',
  'prefer-const': 'error',
  'no-console': 'error',
  '@typescript-eslint/no-explicit-any': 'error',
  '@typescript-eslint/no-non-null-assertion': 'error',
  '@typescript-eslint/no-namespace': 'error',
  'no-restricted-properties': 'off',
}
```

Ajouter une règle qui interdit les `let` au niveau module (`no-restricted-syntax` avec un sélecteur `Program > VariableDeclaration[kind="let"]`).

### 13.2 Scripts npm racine
- `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:integration`, `npm run build`, `npm run check` (enchaîne tout).
- `check` doit passer avant tout commit.

### 13.3 Git
- Branche `main` protégée. Travail sur des branches `feat/`, `fix/`, `chore/`.
- Commits au format Conventional Commits en français ou en anglais (choisir une seule langue et s'y tenir).
- Un commit par étape ou par sous-tâche cohérente.
- Aucun secret dans le dépôt. Vérifier avec un outil de détection de secrets avant le premier push.

---

## 14. Sécurité : liste de contrôle à vérifier à chaque étape

- [ ] Aucune route métier sans middleware d'authentification et de rôle.
- [ ] Aucun DTO ne contient de champ sensible.
- [ ] Aucune donnée utilisateur ne va dans une requête SQL brute.
- [ ] Aucun secret dans le code, les logs ou les réponses d'erreur.
- [ ] Les cookies sont `httpOnly` et `secure` en production.
- [ ] Les entrées sont validées par Zod avant tout traitement.
- [ ] Les fichiers sont vérifiés par leur contenu et stockés sous un nom généré.

---

## 15. Étapes de construction

Pour chaque étape : implémente, écris les tests, exécute `npm run check`, puis **arrête-toi** et présente le rapport demandé en section 16.

**Étape 1 : Dépôt GitHub**
- Créer le dépôt `teachme` (privé), `.gitignore` (Node, `.env`, uploads, `dist`, `coverage`), `README.md` minimal, `.editorconfig`, `.nvmrc` (Node 22).
- *Validation* : dépôt cloné localement, premier commit poussé.

**Étape 2 : Socle TypeScript et monorepo**
- Workspaces npm (`apps/api`, `apps/web`, `packages/shared`), `tsconfig` de base strict, ESLint avec les règles de la section 13.1, Prettier.
- Squelette Express qui répond sur `/api/sante`. Squelette Vite qui affiche une page vide.
- *Validation* : `npm run check` passe ; les deux serveurs démarrent.

**Étape 3 : Configuration, logger, erreurs**
- `load-config.ts` avec validation Zod, `createLogger`, hiérarchie `AppError`, middleware d'erreur, middleware de corrélation.
- Tests unitaires de la configuration (variable manquante → échec explicite) et du middleware d'erreur.
- *Validation* : le serveur refuse de démarrer sans `DATABASE_URL`.

**Étape 4 : Base de données et Prisma**
- Schéma complet (section 9 du livre), migration initiale, seed idempotent, `createPrismaClient` et repositories de base.
- Base locale `teachme_dev` et base `teachme_test`.
- *Validation* : `prisma migrate dev` et `npm run seed` s'exécutent deux fois sans erreur.

**Étape 5 : Composition root et injection**
- `compose.ts`, `create-app.ts`, `start.ts`. Aucune dépendance concrète créée en dehors de `compose.ts`.
- Vérifier avec une recherche dans le code qu'aucun `new PrismaClient`, `new Server`, `pino(` ni singleton n'existe hors de `compose.ts`.
- *Validation* : la liste de vérification passe ; un test démarre l'application avec des dépendances faites.

**Étape 6 : Authentification**
- Inscription, connexion, déconnexion, réinitialisation du mot de passe (jeton à usage unique, expiration 30 minutes).
- Middlewares `requireAuth` et `requireRole`, validation des comptes par le superadmin, rate limiting.
- Tests de sécurité : compte non validé refusé, mauvais mot de passe, rate limit.
- *Validation* : un étudiant non validé reçoit 403 sur toutes les routes métier.

**Étape 7 : Profils, classes, foyers**
- Édition du profil, rattachement à une classe, gestion des classes par le superadmin.
- Deux comptes peuvent partager un email de foyer, mais leur identifiant reste unique.
- *Validation* : tests d'intégration sur ces règles.

**Étape 8 : Bibliothèque privée et partage**
- Module `library` : upload avec vérification MIME, interface `FileStorage`, adaptateur local, URL signées, partage entre amis.
- Tests : un fichier privé est refusé à un tiers ; un fichier partagé est accessible au destinataire seul.
- *Validation* : tous les tests de sécurité de la bibliothèque passent.

**Étape 9 : Cours et ressources**
- Cours rattachés à une classe, ajout de ressources à un cours.
- *Validation* : un étudiant ne voit que les cours de sa classe.

**Étape 10 : Sessions et tirage au sort**
- Création, modification, annulation, inscription. Tirage au sort avec source d'aléa injectée.
- Places de 5 à 10, configurables par le créateur.
- *Validation* : tests de la section 12 sur le tirage.

**Étape 11 : Signalisation Live et WebRTC**
- Serveur Socket.IO, handlers validés, authentification au handshake, relais de signalisation.
- Partage d'écran réservé à l'animateur, autorisation accordée par l'animateur.
- *Validation* : test d'intégration Socket.IO avec deux clients qui échangent une offre et une réponse ; tentative de partage d'écran par un participant refusée.

**Étape 12 : Feedback**
- Avis et note après la fin de la session, un seul avis par participant.
- *Validation* : refus avant la fin de la session ; refus du second avis.

**Étape 13 : Bulletins chiffrés**
- Chiffrement AES-256-GCM (section 9), dépôt, consultation réservée au superadmin, journal d'audit.
- *Validation* : le contenu en base est illisible sans la clé ; un étudiant ne peut pas lire son bulletin ; chaque consultation est journalisée.

**Étape 14 : Interface React**
- Providers, routeur, client HTTP injecté, écrans : inscription, connexion, profil, bibliothèque, cours, sessions, salle Live, feedback, bulletins (superadmin).
- Respect des règles de la section 11, en particulier l'absence d'état global.
- *Validation* : parcours complet utilisable sur ordinateur et téléphone 360 px ; lint et typage propres.

**Étape 15 : Mode local (LAN)**
- Build du front servi par Express, écoute sur `0.0.0.0`, documentation de l'adresse IP fixe et du pare-feu Windows.
- *Validation* : un second appareil du réseau local accède à la plateforme.

**Étape 16 : Recette, déploiement et livraison**
- Tests E2E des parcours critiques (Playwright), déploiement Neon, migrations, HTTPS, procédure de sauvegarde.
- README d'installation complet et guide du superadmin.
- *Validation* : les critères d'acceptation de la section 13 du livre sont cochés ; une personne tierce installe le projet en suivant le README.

---

## 16. Format du rapport à fournir après chaque étape

```
## Étape N : <nom>
### Fichiers créés ou modifiés
- chemin/fichier.ts : rôle
### Commandes exécutées et résultats
- npm run check : OK / échec (détail)
### Tests
- nombre de tests, réussis, échoués, couverture
### Vérifications de la section 3 et 14
- [x] aucun scope global mutable
- [x] aucun membre statique
- [x] aucune dépendance concrète hors compose.ts
### Décisions prises (ambiguïtés)
- ...
### Points ouverts pour la suite
- ...
```

---

## 17. Interdits récapitulatifs

1. Pas de `static` (propriété, méthode, bloc).
2. Pas de `let` ni de `var` au niveau module pour un état mutable.
3. Pas de singleton exporté (Prisma, Socket.IO, logger, QueryClient, configuration).
4. Pas de `any`, pas de `@ts-ignore` non justifié, pas de `console.log`.
5. Pas de secret dans le code, les logs ou les réponses.
6. Pas de contrôle d'accès uniquement côté client.
7. Pas de requête SQL construite par concaténation.
8. Pas d'étape validée sans tests exécutés.
9. Pas de dépendance ajoutée sans justification écrite dans le rapport.
10. Pas de passage à l'étape suivante sans rapport.

---

**Fin du prompt.** Commence par l'étape 1.
