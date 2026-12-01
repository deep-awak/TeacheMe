# TeachMe — guide de développement et d’architecture

TeachMe est une plateforme pédagogique de l’ONG **Les Enfants du Soleil Madagascar**. Elle regroupe les comptes élèves, les classes, les actualités, les quiz et concours, les événements, les élections de délégués, les sessions Live, les ressources et le suivi scolaire.

Le dépôt contient deux backends : le backend Java/Spring Boot, recommandé pour le développement actuel, et le backend Node.js historique, toujours présent pour compatibilité et certaines procédures de démonstration. Les commandes `npm run dev` et `./dev-java.sh` ne démarrent donc pas le même backend.

> Les comptes et mots de passe de démonstration publiés ici sont destinés aux tests locaux uniquement. Pour une base distante, configurez un mot de passe admin dédié et ne réutilisez jamais les identifiants de démo sur des données réelles.

## Sommaire

- [Démarrage local](#démarrage-local)
- [Backend Java](#backend-java-spring-boot)
- [Démonstration ONG](#démonstration-ong)
- [Nettoyer les données de démonstration](#nettoyer-les-données-de-démonstration)
- [Profil, notes et badges Node.js](#profil-notes-et-badges-backend-node-historique)
- [Architecture](#architecture)
- [Authentification Node.js](#inscription-et-authentification-du-backend-node-historique)
- [API Node.js](#api-et-temps-réel-du-backend-node-historique)
- [Configuration Node.js](#configuration-du-backend-node-historique)
- [Déploiement démo sur Render et Aiven](#déploiement-démo-sur-render-et-aiven)
- [Commandes et tests](#commandes-et-tests)

## Démarrage local

### Backend Java et frontend (recommandé)

Prérequis : Docker Engine avec Docker Compose v2, Node.js et npm. Java et Maven ne sont pas nécessaires pour le lancement Docker.

1. Créez `apps/backend-java/.env` et renseignez les paramètres obligatoires de Compose : `AUTH_DB_NAME`, `AUTH_DB_USER`, `AUTH_DB_PASSWORD`, `EDUCATION_DB_NAME`, `EDUCATION_DB_USER`, `EDUCATION_DB_PASSWORD`, `SESSIONS_DB_NAME`, `SESSIONS_DB_USER`, `SESSIONS_DB_PASSWORD`, `RABBITMQ_USER`, `RABBITMQ_PASSWORD`, `JWT_SECRET`, `INTERNAL_SERVICE_TOKEN`, `BULLETIN_ENCRYPTION_KEY` et `CALENDAR_TOKEN_ENCRYPTION_KEY`. Utilisez des secrets aléatoires, gardez ce fichier hors de Git et ne réutilisez pas de secrets de production en local. Le dépôt ne contient pas actuellement de modèle `.env.example` pour ce backend.
2. Depuis la racine du dépôt, lancez le backend Java et le frontend ensemble :

   ```bash
   ./dev-java.sh
   ```

   Le frontend est disponible sur [http://localhost:5173](http://localhost:5173) et la passerelle API sur [http://localhost:8080](http://localhost:8080). La documentation Swagger est accessible sur [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html). `Ctrl+C` arrête le frontend et les conteneurs sans supprimer les volumes PostgreSQL. Le projet Compose `teachme-java-dev` utilise des volumes distincts des anciens projets; les nouvelles bases sont donc vides. Le nom du projet peut être changé avec `COMPOSE_PROJECT_NAME` dans le fichier `.env`.

Pour compiler et tester les modules Java sans Docker, installez JDK 21 et Maven 3.9 ou ultérieur, puis lancez `mvn -B -ntp verify` depuis `apps/backend-java`.

### Backend Node.js historique

Prérequis : Node.js, npm et PostgreSQL en local.

1. Créez `apps/backend/.env` avec au minimum votre URL PostgreSQL locale :

   ```bash
   DATABASE_URL=postgresql://postgres:mot-de-passe@localhost:5432/teachme
   ```

   Adaptez le nom de base et les identifiants à votre installation. Les autres variables de développement ont des valeurs par défaut ; voir la section Configuration.

2. Générez le client Prisma et créez/mettez à jour les tables :

   ```bash
   npm run db:generate
   npm run db:push
   ```

3. Créez les données de présentation :

   ```bash
   npm run demo:seed
   ```

   Le seed est idempotent et refuse les bases distantes par défaut. Un seed distant de données fictives exige une autorisation explicite, un mot de passe admin dédié et ne doit jamais viser une base réelle.

4. Démarrez les deux applications :

   ```bash
   npm run dev
   ```

   Ouvrez [http://localhost:5173](http://localhost:5173). Vite écoute sur toutes les interfaces réseau et affiche aussi l’adresse LAN disponible.

## Démonstration ONG

Les comptes, seeds et instructions de cette section concernent le backend Node.js historique; ils ne permettent pas de se connecter au backend Java.

### Comptes locaux

| Profil | Identifiant | Mot de passe |
|---|---|---|
| Superadmin ONG | `demo.admin` | `TeachMe_Admin!2026` |
| Élève CM2 | `demo.cm2` | `TeachMe_Eleve!2026` |
| Élève 3e | `demo.3e` | `TeachMe_Eleve!2026` |
| Élève Terminale | `demo.terminale` | `TeachMe_Eleve!2026` |
| Comptes de groupe | `demo.etudiant0001` à `demo.etudiant1000` | `TeachMe_Eleve!2026` |

Le seed ajoute notamment une salle Live immédiatement accessible, des groupes et une élection clôturée avec son délégué élu pour chaque classe, des actualités, un quiz, un concours, des événements et trois bulletins fictifs chiffrés pour chaque compte élève `demo.*` (1 003 comptes élèves au total avec les trois profils nommés). Ces bulletins de démonstration sont explicitement consentis pour l’affichage de leurs résumés dans le profil. Chaque compte élève de démonstration reçoit aussi des badges fictifs et un portrait illustré; le délégué élu reçoit le badge de délégué.

L’espace élève sépare **Actualités** et **Programme scolaire**. Les actualités publiées pour une classe ne sont visibles que par ses élèves, tandis que les annonces sans classe cible restent globales. Le programme liste, par année scolaire et par type, les leçons, exercices, examens et concours accessibles à tous les groupes de la classe. Le seed crée des exemples fictifs pour chaque classe afin de montrer ces catégories; ils ne constituent pas un programme officiel et doivent être remplacés par des ressources validées par l’équipe pédagogique.

Le programme affiche aussi des liens Éduscol classés par niveau (cycles 2, 3 et 4, puis français et mathématiques au lycée) comme **comparaison avec la France uniquement**. Le [Ministère de l’Éducation nationale de Madagascar](https://www.education.gov.mg/) renvoie vers sa bibliothèque numérique « Programmes d’études », mais aucune API publique de programme n’a été identifiée; TeachMe ne copie donc pas ces contenus et n’affiche pas le programme français comme programme malgache. Les actualités publiques du ministère sont récupérées via son API WordPress (`/wp-json/wp/v2/posts`) et affichées sous forme de titres liés à la source, sans être transformées en événements.

Les concours de programmation de démonstration sont des défis de logique/QCM sans exécution de code fourni par les élèves; les résultats corrects sont agrégés par groupe. Le superadmin peut aussi planifier un examen QCM pour une classe, définir une période d’ouverture et consulter les scores individuels. Chaque élève ne peut soumettre qu’une tentative pendant la période.

### Scénario suggéré

1. Connectez trois comptes dans trois profils de navigateur isolés (par exemple Chrome normal, Chrome privé et Firefox) sur `http://localhost:5173`.
2. Connectez `demo.admin` dans un navigateur et deux comptes `demo.etudiant...` sélectionnés pour la salle dans les autres. Le seed affiche la liste exacte des élèves autorisés après **Salle Live immédiate**.
3. Avec le superadmin, ouvrez **Sessions**, puis **Salle Live de test — bienvenue !**. Les élèves sélectionnés rejoignent la même salle. Autorisez caméra et micro si le navigateur le demande.
4. Dans **Administration ONG**, utilisez le panneau **Commandes de démonstration** pour relancer immédiatement le tirage et démarrer une session ayant des inscrits. Le raccourci ne fabrique pas d’inscriptions : les élèves doivent d’abord s’inscrire.
5. Dans **Actualités**, les élèves peuvent répondre au quiz, tenter le concours, s’inscrire à un événement et voter pour leur délégué. Dans **Programme scolaire**, ils filtrent les ressources de leur classe par année ou par type. Revenez au panneau admin pour clôturer une urne après les vrais votes. Le résultat et le badge de délégué sont produits à partir des votes enregistrés.
6. Dans **Mon profil**, consultez les moyennes et les notes par matière des bulletins de démonstration ainsi que les badges obtenus.

Les commandes accélérées ne sont activées que lorsque le backend est en `development` **et** que `DATABASE_URL` vise `localhost`, `127.0.0.1` ou `::1`. Elles ne sont pas disponibles en production. La clôture anticipée d’une urne compte les votes déjà déposés ; elle ne crée pas de faux bulletins.

### Nettoyer les données de démonstration

La commande suivante est réservée à une base distante, exige une confirmation explicite, et conserve `demo.admin` ainsi que les classes. Elle supprime les autres comptes et les données de démonstration (cours, sessions, bulletins, badges, publications et groupes). Les dossiers par défaut du superadmin sont recréés automatiquement.

```bash
npm run admin:clean-demo --workspace apps/backend -- --keep=demo.admin --confirm=DELETE_DEMO_DATA_KEEP_SUPERADMIN
```

Le mot de passe existant du superadmin est conservé; il n’est pas possible de le retrouver à partir de son hash. Pour le changer sans exposer le nouveau mot de passe, lancez cette commande depuis le dépôt avec `apps/backend/.env` configuré pour la base voulue :

```bash
npm run admin:reset-password --workspace apps/backend
```

La saisie est masquée et le hash est mis à jour en une transaction dans l’état TeachMe et la table `users`.

### Test vidéo depuis un autre appareil

Sur le même ordinateur, `localhost` est une origine sécurisée pour la caméra et le micro. Depuis un téléphone ou un autre ordinateur, une adresse IP servie en HTTP ne permet généralement pas l’accès caméra/micro. Configurez un certificat local de confiance, par exemple avec `mkcert` :

```bash
mkcert -install
mkdir -p apps/frontend/certs
mkcert -cert-file apps/frontend/certs/lan.pem -key-file apps/frontend/certs/lan-key.pem localhost 127.0.0.1 192.168.1.20
VITE_DEV_HTTPS_CERT=certs/lan.pem VITE_DEV_HTTPS_KEY=certs/lan-key.pem npm run dev
```

Remplacez `192.168.1.20` par l’adresse LAN de l’ordinateur. Les chemins des certificats sont relatifs à `apps/frontend`; `apps/frontend/certs/` est ignoré par Git. Il faut approuver l’autorité du certificat sur chaque appareil utilisé.

## Profil, notes et badges (backend Node historique)

Dans le backend Node historique, le profil montre l’évolution des moyennes générales par période, les notes par matière du dernier bulletin autorisé et les badges du compte connecté. Son graphique est construit avec les résultats enregistrés dans les bulletins. Le backend Java dispose séparément d’APIs d’évaluations et de tentatives. Dans **Informations personnelles**, chaque compte peut choisir parmi 24 portraits illustrés locaux et les modifier sans dépendre d’un service d’images externe. Les portraits sont volontairement adaptés à tous les âges.

Les comptes de démonstration sont préremplis avec des notes et badges explicitement fictifs afin de faire apparaître le graphique et les cartes de réussite immédiatement. Ne copiez jamais ces données sur des comptes réels.

Les bulletins complets restent chiffrés avec AES-256-GCM et leur déchiffrement complet reste réservé au superadmin, avec journalisation des accès. Au dépôt d’un bulletin, le bénéficiaire peut donner séparément son accord pour que **son propre profil** affiche uniquement sa moyenne et ses notes par matière. L’établissement, l’appréciation et le bulletin complet ne sont pas renvoyés par l’API du profil. Les bulletins antérieurs à cette autorisation ne sont pas inclus dans le graphique.

Badges automatiques :

- **Quiz** : première bonne réponse à un quiz.
- **Concours** : première bonne réponse enregistrée pour un concours à choix multiples ; une seule personne gagne ce badge par concours.
- **Événement** : inscription à une rencontre publiée. Le badge indique une inscription, pas une présence physique vérifiée.
- **Vie de classe** : élection comme délégué après clôture du scrutin.

## Architecture

Les détails de stockage, d’authentification, d’API et de démonstration marqués **Node historique** décrivent l’ancienne implémentation. Le backend Java est présenté dans sa propre section et utilise des bases, des migrations et des mécanismes d’authentification distincts.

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
    vite.config.ts
  backend/
    # Backend Node.js historique : voir les sections identifiées comme telles
    prisma/                    # schéma Prisma découpé par domaine
    src/
      server.ts                 # démarrage Express, Socket.IO et cycle des sessions
      compose.ts                # assemblage des dépendances de l’application
      modules/
        admin/{controller,route,service}/
        assessments/{controller,route,service}/
        auth/{controller,route,service}/
        bulletins/{controller,route,service}/
        community/{controller,route,service}/
        courses/{controller,route,service}/
        library/{controller,route,service}/
        live/{controller,model,route}/
        profile/{controller,route,service}/
        public/{controller,route}/
        sessions/{controller,route,service}/
      routes/                   # composition du routeur et des middleware
      services/                 # assemblage du service métier
      controllers/              # gestionnaires transversaux, dont les erreurs
      models/                   # état métier et persistance PostgreSQL
      lib/                      # configuration, sécurité, stockage et erreurs
      validators/               # validation des requêtes HTTP
      types/                    # déclarations TypeScript centralisées
      utils/                    # utilitaires partagés
    seed/                       # scripts et données de démonstration
      seedDemoData.ts           # orchestrateur du seed de démonstration
      seedDemoElections.ts     # élections clôturées et délégué par classe
  backend-java/
    platform-contracts/       # contrats partagés et format d’erreurs API
    gateway-service/          # passerelle HTTP et documentation OpenAPI
    auth-service/             # OAuth Google et émission des JWT
    education-service/        # classes, cours et domaines pédagogiques
    sessions-service/         # sessions et intégration Calendar/Meet
    historical-importer/      # import de l’état historique
packages/
  shared/src/                   # contrats Zod et types par domaine
  tests/backend/services/       # tests backend regroupés dans leur workspace
README.md
package.json
```

Les applications, les contrats et les tests Node.js sont des workspaces npm distincts. `@teachme/shared` contient les contrats Zod et types indépendamment du frontend et du backend Node.js. Le backend Java est un réacteur Maven distinct, décrit plus bas.

### Frontend

- React et TypeScript, servi en développement par Vite.
- `App.tsx` choisit l’écran selon l’utilisateur et l’onglet actif.
- `AppContext.tsx` fournit le compte connecté, la navigation, les notifications et l’ouverture de la salle Live.
- Chaque domaine d’interface est isolé dans `src/features/`.
- Les types frontend nommés sont regroupés dans `src/types/`; les composants partagés sont centralisés dans `src/components/ui/`.
- Les vues authentifiées sont chargées à la demande par `src/router/viewRegistry.ts`; les écrans publics utilisent aussi le chargement différé.
- `src/lib/seo.ts` et `src/hooks/useDocumentSeo.ts` mettent à jour les titres, descriptions, canonicales et métadonnées sociales selon la route publique.
- Tous les imports internes du frontend utilisent l’alias `@/`, configuré dans Vite et TypeScript.
- `lib/httpClient.ts` envoie les requêtes vers `/api`, conserve les cookies avec `credentials: include` et convertit les erreurs HTTP en `HttpApiError`.
- TanStack Query conserve en mémoire les réponses par utilisateur et persiste les classes, les cours publics, les actualités publiques et le programme de cours associé au compte connecté dans `localStorage` (durée maximale : 24 h). Le programme est isolé par identifiant de compte et supprimé lors d’une déconnexion ou d’un changement de compte; les notes, bulletins, données de bibliothèque et autres réponses privées ne sont pas persistés.
- Les réponses GET de l’API varient selon le cookie de session. Les routes avec des données personnelles (profil, communauté, bibliothèque, bulletins, sessions, examens et administration) utilisent `no-store`; les autres peuvent être revalidées avec les ETags Express, sans retransmettre leur contenu si elles n’ont pas changé. Cela réduit le trafic, mais les services qui lisent tout `TeachMeState` continuent de le reconstruire côté serveur.
- Vite relaie `/api` et `/socket.io` vers le backend.

### Backend Node.js historique

- `src/server.ts` démarre Express et Socket.IO, installe les middlewares JSON/cookies et lance la vérification périodique des horaires de session.
- `src/compose.ts` injecte les dépendances du stockage PostgreSQL, des services métier, de l’email, des fichiers, du chiffrement et des tokens.
- `src/modules/<domaine>/route/` ne fait que relier les URL, middlewares et méthodes de contrôleur; `src/modules/<domaine>/controller/` valide les entrées et construit les réponses HTTP; `src/modules/<domaine>/service/` porte les règles métier.
- `src/routes/apiRouter.ts` compose les routes et middlewares; `src/controllers/errorController.ts` centralise les erreurs HTTP, `src/validators/` regroupe les validateurs runtime et `src/utils/` les utilitaires partagés.
- Les types applicatifs nommés sont regroupés dans `src/types/` par domaine (API, configuration, données, sécurité, stockage et services). Les contrats partagés frontend/backend restent dans `@teachme/shared`.
- Les imports internes du backend et les tests vers son code source utilisent l’alias `@/`, configuré dans les `tsconfig.json` du backend et des tests. Les imports de Node.js et des dépendances npm conservent leurs noms de package.
- `src/models/` contient l’état métier et les transactions PostgreSQL; `src/lib/` regroupe la configuration, les erreurs, la sécurité et le stockage.
- Les comportements propres aux publications sont isolés dans `src/modules/community/service/publicationStrategies.ts` : une stratégie par type prend en charge les champs spécifiques, les réponses aux quiz/concours et les inscriptions aux événements.
- `src/modules/live/` regroupe le protocole, l’état, le signaling et les handlers des salles Live.

### Inscription et authentification du backend Node historique

Il existe deux parcours d’inscription :

1. **Étudiant externe** : le frontend charge les classes via `GET /api/classes`, puis envoie `POST /api/auth/register`. Le backend valide le formulaire avec `RegisterSchema`, vérifie l’unicité de l’identifiant et de l’email, vérifie la classe et hache le mot de passe avec scrypt. Par défaut (`EMAIL_VERIFICATION_ENABLED=false`), le compte est immédiatement activé, affecté à un groupe et connecté. Si `EMAIL_VERIFICATION_ENABLED=true`, Google SMTP envoie un code à 6 chiffres valable 10 minutes à valider sur `POST /api/auth/verify-email`.
2. **Bénéficiaire créé par l’ONG** : un superadmin appelle `POST /api/admin/beneficiaries`. Le compte est en attente avec un code d’activation valable 10 minutes (transmis manuellement par l’ONG lorsque `EMAIL_VERIFICATION_ENABLED=false`, ou envoyé via Google SMTP si activé). Le bénéficiaire choisit son mot de passe en saisissant ce code sur `POST /api/auth/verify-email`.

La connexion utilise `POST /api/auth/login`. Le token signé est placé dans un cookie `teachme_session` `HttpOnly`, `SameSite=Lax` et `Secure` en HTTPS/production. `GET /api/auth/me` restaure le compte au chargement ; `POST /api/auth/logout` efface le cookie. Les routes privées passent par `requireAuth`. Les routes d’authentification, d’inscription, de propositions d’événements et d’écriture communautaire ont des limites de débit.

### Données et stockage

Le schéma Prisma est organisé dans [apps/backend/prisma/](./apps/backend/prisma/) : `schema.prisma` déclare le générateur et la source de données, les fichiers adjacents définissent les modèles et enums par domaine. Il contient des modèles relationnels historiques ainsi que `TeachMeState`. **Dans le code applicatif actuel, la source de vérité métier est le JSON `payload` de la ligne `teachme_state`**, et non toutes les tables historiques du schéma.

`apps/backend/src/types/database.ts` décrit le typage de l’état métier : utilisateurs, classes, cours, ressources, dossiers, sessions, avis, bulletins chiffrés, audit des bulletins, propositions et actualités, groupes de classe, publications globales, élections et badges. `apps/backend/src/models/jsonStore.ts` fournit ses constructeurs et helpers; `prismaStore.ts` lit et écrit cet état dans PostgreSQL. Chaque mise à jour est sérialisée et exécutée dans une transaction qui verrouille la ligne `teachme_state` (`SELECT ... FOR UPDATE`). Les comptes sont également synchronisés dans la table Prisma `users` pour l’unicité et l’indexation.

Les fichiers privés de bibliothèque et les pièces jointes de bulletins restent sous `STORAGE_LOCAL_DIR`; leurs identifiants seuls sont conservés dans l’état métier. Les médias ajoutés à un cours explicitement public par le superadmin sont envoyés dans `lurevia/lurevia-media/teachme/{images,videos,pdf}` via l’API GitHub. Ces fichiers sont publics et restent dans l’historique Git; ne publiez que du contenu pédagogique autorisé. L’application n’enregistre pas encore les sessions Live; cette fonction nécessitera un stockage privé R2.

### Règles des principales fonctionnalités

- **Classes et groupes** : affectation des élèves à des groupes de 25 maximum ; les élections de délégué sont rattachées à ces groupes.
- **Actualités** : publications admin visibles par les élèves, réactions/commentaires, illustrations locales, vidéos YouTube en mode confidentialité renforcée, quiz à réponse unique, concours à choix multiples, inscriptions aux événements et fil de groupe.
- **Concours** : une bonne réponse gagne le badge si elle est la première enregistrée par le backend.
- **Élections** : votes secrets, un vote par membre ; les résultats ne sont publiés qu’à la clôture. Les raccourcis de clôture sont réservés au mode démo local.
- **Sessions Live** : l’animateur choisit les classes cibles et les horaires ; seules les classes ciblées peuvent s’inscrire. Le tirage automatique intervient cinq minutes avant le début et les identités des participants ne sont visibles qu’à partir de cette échéance. Le cycle serveur met ensuite la session en direct puis la termine à l’heure prévue.
- **Salle Live** : la salle WebRTC authentifie chaque connexion Socket.IO et exige que la session soit dans sa plage horaire. L’animateur, le superadmin et les élèves sélectionnés peuvent entrer. Tous les participants actifs peuvent envoyer des messages ; le partage d’écran est limité à l’animateur ou aux élèves autorisés.
- **Bulletins** : chiffrés avec AES-256-GCM avant écriture ; le déchiffrement complet est réservé au superadmin et crée une entrée d’audit. Un résumé chiffré par bulletin n’est envoyé au profil de son propriétaire qu’après consentement spécifique.

## Backend Java (Spring Boot)

Le backend Java utilise Spring Boot 3, Java 21, Maven, PostgreSQL, Flyway et RabbitMQ. Il est organisé en modules Maven : `platform-contracts`, `gateway-service`, `auth-service`, `education-service`, `sessions-service` et `historical-importer`. Docker Compose démarre la passerelle et les services, avec une base PostgreSQL isolée par service. Consultez [`apps/backend-java/README.md`](apps/backend-java/README.md) pour les détails de configuration et d’import.

Les parcours pris en charge incluent l’authentification Google et les JWT, les profils et classes, cours et programmes, évaluations, devoirs et remises, communauté et publications, bibliothèque, bulletins chiffrés, tableaux de bord, collaboration/messagerie, notifications et audit, ainsi que les sessions, présences et intégration Google Calendar/Meet. La couverture réelle et les intégrations externes doivent être vérifiées dans l’environnement de déploiement; les identifiants Google et SMTP ne sont pas fournis.

#### Connexion Google et premier administrateur

Dans `apps/backend-java/.env`, configurez `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` à partir d’un client OAuth Google de type **Application Web**. Pour le développement local, autorisez l’origine JavaScript `http://localhost:5173` et l’URI de redirection exacte `http://localhost:8080/api/auth/oauth2/callback/google`. Le retour Google Calendar est distinct : `http://localhost:8080/api/sessions/calendar/callback`. Configurez `GOOGLE_REDIRECT_URI` si l’URL publique diffère; en production, utilisez les callbacks HTTPS publics.

La première connexion Google avec une adresse vérifiée égale à `INITIAL_ADMIN_EMAIL` (par défaut `randriasolofo770@gmail.com`) crée le premier compte `SUPERADMIN` actif, uniquement si aucun superadministrateur n’existe déjà. Il n’y a pas de mot de passe admin séparé. Pour un autre compte initial, définissez `INITIAL_ADMIN_EMAIL` avant de démarrer le service Auth.

#### API et disponibilité

Les appels applicatifs passent par `http://localhost:8080`. Swagger UI est disponible à `/swagger-ui.html`; les documents OpenAPI des services sont servis par la passerelle. Les sondes de disponibilité sont accessibles sous `/actuator/health/readiness`. Les ports internes des services et des bases ne sont pas publiés sur l’hôte par Compose.

#### Variables Java principales

Les mots de passe de bases, `RABBITMQ_PASSWORD`, `JWT_SECRET`, `INTERNAL_SERVICE_TOKEN`, `BULLETIN_ENCRYPTION_KEY` et `CALENDAR_TOKEN_ENCRYPTION_KEY` sont obligatoires pour Compose. Les clés d’encryption doivent être des valeurs Base64 représentant 32 octets aléatoires; gardez les mêmes clés tant que les données chiffrées correspondantes sont conservées. Les variables `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `INITIAL_ADMIN_EMAIL`, `FRONTEND_BASE_URL`, `PUBLIC_API_BASE_URL`, `SECURE_COOKIES`, `CORS_ALLOWED_ORIGINS`, `DEMO_MODE` et `EMAIL_NOTIFICATIONS_ENABLED` règlent les intégrations et le comportement de l’application; leurs valeurs par défaut figurent dans `apps/backend-java/compose.yaml` et les fichiers `application.yml`.

## API et temps réel du backend Node historique

Toutes les routes HTTP sont préfixées par `/api`. Les routes privées utilisent le cookie de session.

| Domaine | Routes principales |
|---|---|
| Santé et classes | `GET /healthz`, `GET /sante`, `GET /classes` |
| Inscription | `POST /auth/register` envoie un code à 6 chiffres, `/auth/verify-email` le valide, `/auth/resend-verification` en renvoie un, puis `/auth/login`, `/auth/logout`, `GET /auth/me` |
| Profil | `PUT /profile`, `GET /profile/learning` |
| Communauté | `GET /community`, création de publications/commentaires, réactions, votes, réponses quiz/concours, inscription aux événements |
| Administration | comptes, statut, classes, actualités et publication des propositions d’événements |
| Démo locale | `GET /admin/demo`, lancement immédiat d’un tirage/session, clôture immédiate d’une urne |
| Cours | `GET /courses/public`, `GET /courses`, `POST /courses`, `POST /courses/:id/assets` (média public du superadmin) |
| Bibliothèque | liste, dépôt, partage, téléchargement, déplacement en dossier et suppression |
| Sessions | `GET/POST /sessions`, inscription, tirage normal, annulation et avis |
| Bulletins | liste des résumés, dépôt, déchiffrement superadmin et audit |

Socket.IO écoute sur `/socket.io`. Une connexion doit présenter le cookie TeachMe. `session:join` contrôle l’horaire, la sélection et la classe ; une fois dans la salle, Socket.IO relaie la signalisation WebRTC (offres, réponses, candidats ICE), les messages, les changements de caméra/micro/partage et les départs. Le chat est disponible pour tous les membres actifs de la salle.

## Configuration du backend Node historique

Créez `apps/backend/.env` pour le développement local ou configurez ces variables dans le panneau de votre hébergeur :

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
| `GITHUB_MEDIA_OWNER` | Propriétaire du dépôt de médias (ex. `lurevia`) |
| `GITHUB_MEDIA_REPO` | Dépôt de médias public (ex. `lurevia-media`) |
| `GITHUB_MEDIA_BRANCH` | Branche cible (défaut `main`) |
| `GITHUB_MEDIA_TOKEN` | Token privé avec permission Contents: Read and write sur ce dépôt |
| `EMAIL_VERIFICATION_ENABLED` | `false` par défaut (activation directe sans email) ; `true` pour exiger un code email via Google SMTP |
| `SMTP_HOST` | Hôte SMTP (défaut `smtp.gmail.com`) |
| `SMTP_PORT` | Port SMTP (`465` SSL ou `587` STARTTLS, défaut `465`) |
| `SMTP_USER` | Adresse Gmail utilisée pour l’envoi (requis si `EMAIL_VERIFICATION_ENABLED=true`) |
| `SMTP_PASS` | Mot de passe d’application Google (requis si `EMAIL_VERIFICATION_ENABLED=true`) |
| `SMTP_FROM_EMAIL` | Expéditeur affiché (optionnel, ex. `TeachMe <moncompte@gmail.com>`) |
| `VITE_DEV_HTTPS_CERT`, `VITE_DEV_HTTPS_KEY` | Certificat et clé HTTPS Vite, chemins relatifs à `apps/frontend` |

En production, `SESSION_SECRET`, `BULLETIN_ENCRYPTION_KEY` et une `APP_URL` HTTPS sont exigés (`SMTP_USER` et `SMTP_PASS` uniquement si `EMAIL_VERIFICATION_ENABLED=true`). Ne mettez jamais `SMTP_PASS` dans le frontend, Git ou un message. La clé locale de développement est déterministe pour garder les bulletins de test déchiffrables après redémarrage ; elle ne doit pas servir en production.

## Déploiement démo sur Render et Aiven

Cette procédure vise une **démo publique avec des données fictives**, pas une mise en production avec de vrais élèves. Les offres gratuites peuvent redémarrer, suspendre ou supprimer des ressources et n’offrent pas de disponibilité garantie. Consultez les [limites Render gratuites](https://render.com/docs/free), les [Cron Jobs Render](https://render.com/docs/cronjobs) et le [tarif PostgreSQL Aiven](https://aiven.io/pricing/postgresql) avant de commencer.

### 1. Créer PostgreSQL sur Aiven

1. Créez un compte Aiven, puis **Create service → PostgreSQL → Free**. Le niveau Free affiché par Aiven inclut actuellement 1 CPU, 1 Go de RAM et 1 Go de stockage ; le fournisseur et la région ne sont pas sélectionnables et il n’y a pas de connection pooling.
2. Attendez l’état **Running**, puis ouvrez **Quick connect** et copiez la chaîne PostgreSQL TLS. Elle contient les identifiants : gardez-la privée et préservez `sslmode=require`.
3. Préparez le schéma depuis la racine du dépôt, après avoir défini `DATABASE_URL` à la chaîne Aiven :

   ```bash
   npm run db:generate
   npm run db:push
   ```

`db:push` crée les tables nécessaires. Sauvegardez la chaîne Aiven pour l’étape Render ; ne la mettez pas dans Git.

### 2. Déployer l’application sur Render

Le backend sert aussi le build du frontend en production : un seul Web Service évite les problèmes de cookies et de CORS entre deux domaines.

1. Poussez le dépôt sur GitHub/GitLab et, dans Render, choisissez **New → Web Service** puis connectez ce dépôt.
2. Laissez **Root Directory** vide (racine du monorepo).
3. Configurez :

   | Champ Render | Valeur |
   |---|---|
   | Build Command | `npm ci --include=dev && npm run db:generate && npm run build` |
   | Start Command | `npm run start --workspace apps/backend` |
   | Health Check Path | `/healthz` |
   | Instance Type | `Free` pour une démo avec démarrage à froid |

4. Ajoutez ces variables d’environnement dans Render :

   | Variable | Valeur |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | chaîne TLS copiée depuis Aiven |
   | `APP_URL` | URL HTTPS Render exacte de ce service, par ex. `https://teachme-demo.onrender.com` |
   | `SESSION_SECRET` | valeur aléatoire privée d’au moins 32 caractères ; par exemple `openssl rand -hex 32` |
   | `BULLETIN_ENCRYPTION_KEY` | **pour la base Aiven déjà seedée**, recopiez la valeur existante dans `apps/backend/.env` ; ne la régénérez pas |
   | `EMAIL_VERIFICATION_ENABLED` | `false` *(ou `true` si vous configurez Google SMTP ci-dessous)* |
   | `SMTP_HOST` | `smtp.gmail.com` *(optionnel si vérification désactivée)* |
   | `SMTP_PORT` | `465` |
   | `SMTP_USER` | adresse Gmail de la plateforme *(requis si `EMAIL_VERIFICATION_ENABLED=true`)* |
   | `SMTP_PASS` | mot de passe d’application Google *(requis si `EMAIL_VERIFICATION_ENABLED=true`)* |
   | `SMTP_FROM_EMAIL` | `TeachMe <adresse@gmail.com>` *(optionnel)* |
   | `GITHUB_MEDIA_OWNER` | `lurevia` |
   | `GITHUB_MEDIA_REPO` | `lurevia-media` |
   | `GITHUB_MEDIA_BRANCH` | `main` |
   | `GITHUB_MEDIA_TOKEN` | token GitHub privé avec Contents: Read and write, limité au dépôt médias |

   Google SMTP nécessite l’activation de la validation en 2 étapes sur le compte Gmail et la génération d’un **mot de passe d’application** dédié pour `SMTP_PASS`. `PORT` est fourni par l’hébergeur.

   L’ajout d’un média à un cours public crée un commit dans le dépôt GitHub et rend le fichier accessible publiquement. Les PDF de bulletins, ressources privées et enregistrements Live ne passent pas par cette intégration. Un fichier supprimé du dépôt peut rester dans l’historique Git.

5. Lancez le déploiement. Le contrôle `/healthz` confirme que le processus HTTP est actif. Les nouvelles routes du frontend continuent de fonctionner sous le même domaine et l’API reste sous `/api`.

`npm ci --include=dev` est nécessaire même avec `NODE_ENV=production` : Vite et son plugin Tailwind sont des dépendances de développement requises pendant la compilation du frontend.

**Conservez `BULLETIN_ENCRYPTION_KEY` en lieu sûr et ne la changez pas après avoir enregistré des bulletins.** Sans la même clé, les bulletins déjà chiffrés ne pourront plus être déchiffrés. Si vous déployez une base neuve sans bulletin, générez une clé avec `openssl rand -base64 32` et enregistrez-la durablement dans Render. `STORAGE_LOCAL_DIR` est sur le disque éphémère Render gratuit : les pièces jointes téléversées peuvent disparaître lors d’un redémarrage ou d’un déploiement. Les images d’actualités de démonstration, elles, sont livrées avec l’application.

### 3. Charger les comptes et données fictifs (facultatif)

Le seed refuse les bases distantes par défaut. Ne l’exécutez que sur une base Aiven **vide, dédiée à la démo**, jamais sur une base contenant des élèves ou des données réelles. Il crée 1 000 comptes `demo.etudiant...`, les comptes `demo.cm2`, `demo.3e`, `demo.terminale`, des bulletins et des badges fictifs.

Pour autoriser explicitement ce seed distant depuis votre poste, exportez temporairement la chaîne Aiven, **la même clé `BULLETIN_ENCRYPTION_KEY` que Render**, et un mot de passe admin propre à ce déploiement (20 caractères minimum) :

```bash
export DATABASE_URL='postgresql://...aivencloud.com:.../defaultdb?sslmode=require'
export BULLETIN_ENCRYPTION_KEY='la-même-clé-base64-que-sur-render'
export ALLOW_REMOTE_DEMO_SEED=true
read -rsp 'Mot de passe admin dédié (20 caractères minimum) : ' DEMO_ADMIN_PASSWORD
printf '\n'
export DEMO_ADMIN_PASSWORD
NODE_ENV=development npm run demo:seed
unset DATABASE_URL BULLETIN_ENCRYPTION_KEY ALLOW_REMOTE_DEMO_SEED DEMO_ADMIN_PASSWORD
```

Le compte admin distant n’utilise donc pas le mot de passe local publié dans ce README. Le mot de passe des comptes élèves de démonstration est partagé et destiné uniquement aux données fictives ; ne rendez pas ces comptes accessibles si vous introduisez des données personnelles. Le panneau de commandes accélérées reste désactivé sur Render en `production` ; les sessions et élections y suivent leur calendrier normal.

### 4. Sommeil gratuit et cron

- **Render Free endort le Web Service après 15 minutes sans trafic entrant** ; le premier visiteur peut attendre environ une minute. Render peut aussi redémarrer le service et limite les instances gratuites à 750 heures par mois. La salle Live et les traitements horaires en mémoire ne fonctionnent donc pas en continu.
- **Un Cron Render n’est pas gratuit** : le tarif officiel indique un minimum de 1 USD par mois et par Cron Job. Si vous acceptez ce coût, créez un Cron Job sur le même dépôt, avec une commande qui se termine :

  ```bash
  curl --fail --silent --show-error --max-time 10 "$TEACHEME_URL/healthz" >/dev/null
  ```

  Laissez aussi **Root Directory** vide, utilisez `npm ci` comme Build Command et `curl --fail --silent --show-error --max-time 10 "$TEACHME_URL/healthz" >/dev/null` comme Command. Définissez `TEACHME_URL` à l’URL HTTPS Render et choisissez `*/10 * * * *`. Cela génère du trafic entrant régulier et peut éviter la mise en veille par inactivité, mais **ne garantit pas** l’absence de redémarrage, d’interruption ni de dépassement des limites gratuites. Le Cron ne maintient pas Aiven en vie et ne remplace ni les sauvegardes ni un plan avec disponibilité garantie.
- Aiven PostgreSQL est un service séparé du backend Render ; aucun cron applicatif n’est requis pour « réveiller » la base. Le niveau gratuit reste limité (notamment 1 Go et pas de pooling) et n’est pas adapté à une base de production.
- Pour un service toujours disponible, des sessions Live fiables, des emails transactionnels et des données d’élèves, choisissez un plan d’hébergement payant avec sauvegardes et stockage persistant. N’utilisez pas les comptes de démo ni les identifiants partagés pour cela.

## Commandes et tests

Depuis la racine :

```bash
npm run dev          # backend et frontend
npm run dev:backend
npm run dev:frontend
npm run lint         # vérification TypeScript des applications et tests
npm test             # tests regroupés dans packages/tests
npm run build        # build frontend et vérification backend
npm run db:generate  # génération Prisma
npm run db:push      # synchronisation du schéma PostgreSQL
npm run db:studio    # Prisma Studio
npm run demo:seed    # données locales de démonstration
```

Les tests backend sont maintenus dans `packages/tests` et se lancent avec `npm test`.

Pour les modules Java, lancez `mvn -B -ntp verify` depuis `apps/backend-java`. Le build de production frontend reste disponible avec `npm run build --workspace apps/frontend`.
