---
sessionId: session-261128-223201-1elm
---

# Requirements

### Objectif
Remplacer le backend Express par un backend Java Spring Boot organisé en services, sécurisé, lisible, testable et lançable par Docker, sans perdre les fonctionnalités TeachMe utilisées aujourd’hui.

### Portée
- Reprendre les domaines exposés par `apps/backend/src/routes/apiRouter.ts` : public, authentification, administration, profils, classes, cours, communauté, évaluations, bibliothèque, bulletins, programmes officiels et sessions.
- Préserver les routes et réponses `/api` compatibles avec le frontend quand c’est possible ; adapter seulement les parcours devenus différents (connexion Google et ouverture d’une réunion Meet).
- Remplacer le login par mot de passe par Google OAuth/OIDC. Les profils existants ne sont liés qu’après validation de l’adresse Google ; une nouvelle inscription Google crée un profil élève en attente de validation ONG. Un utilisateur ne peut jamais s’attribuer un rôle privilégié.
- Conserver les règles de sessions existantes et créer automatiquement le Meet au nom du compte Google de l’animateur, après son consentement Calendar.
- Remplacer la persistance métier `teachme_state` par des bases PostgreSQL relationnelles appartenant aux services et fournir un importateur de l’état existant.
- Fournir les fichiers de construction et de lancement Docker, sans secrets intégrés aux images ou au dépôt.

### Hors portée
- Réécrire toute l’interface React ; seules les adaptations auth, consentement Calendar et accès Meet nécessaires sont incluses.
- Conserver la salle vidéo WebRTC TeachMe en parallèle de Google Meet.

# Technical Design

### Implémentation actuelle
- `apps/backend/src/routes/apiRouter.ts` enregistre les routes par domaine et partage un service applicatif commun ; `apps/backend/src/compose.ts` assemble stockage, sécurité et services ; `apps/backend/src/server.ts` sert aussi le frontend, le health check et le cycle de vie des sessions.
- Le README décrit PostgreSQL, mais l’état métier principal est conservé dans le JSON `teachme_state`, avec un stockage relationnel partiel. Il n’existe actuellement aucun `pom.xml` ni code Java.
- `apps/frontend/src/lib/httpClient.ts` consomme les réponses et routes `/api`. `apps/frontend/src/components/auth/AuthScreen.tsx` et `useAuthActions.ts` pilotent aujourd’hui login, inscription et vérification par mot de passe/email.
- `apps/frontend/src/features/sessions/SessionsView.tsx` et `apps/frontend/src/features/live/useLiveRoomConnection.ts` s’appuient sur les salles Socket.IO/WebRTC. Les tests de `packages/tests/backend/services/teachmeService.sessions.test.ts` documentent notamment les classes cibles, la fermeture des inscriptions, le tirage cinq minutes avant le début et les transitions automatiques.

### Décisions structurantes
- Créer un réacteur Maven Java 21 / Spring Boot 3 composé d’une passerelle API et des services `auth`, `education` et `sessions`. Pour le backend HTTP, interpréter le souhait « MVP » comme une architecture Spring MVC en couches `controller → service → repository` avec DTOs et validation ; un Presenter n’apporte pas de rôle utile à cette API.
- Chaque service possède sa base PostgreSQL et ses migrations Flyway. La passerelle préserve les chemins `/api` et achemine vers le service propriétaire ; aucune lecture directe de la base d’un autre service n’est autorisée.
- Employer REST avec JWT pour les vérifications synchrones nécessaires aux autorisations et classes ciblées, et RabbitMQ avec transactional outbox pour les événements asynchrones. Les événements et commandes sont idempotents.
- Authentifier par Google OIDC ; l’API émet une session dans un cookie `HttpOnly`, `Secure` en production, avec protection CSRF et règles CORS explicites. Les rôles ONG/superadmin sont attribués uniquement par administration autorisée.
- Séparer la connexion Google du consentement Calendar. Chaque animateur autorise explicitement le scope Calendar nécessaire ; `sessions` chiffre le refresh token au repos avec une clé externe aux images, puis crée/met à jour le Meet via Google Calendar API. Un échec ou un consentement absent ne doit pas produire de faux lien.
- Garder les DTOs et comportements frontend en français quand ils font partie du contrat partagé ; les identifiants utilisateurs sont des UUID stables référencés entre bases, sans clé étrangère inter-service.

### Contrats de données
- `auth` détient l’identité (`userId`, Google `sub`, email vérifié, rôles, statut d’approbation). `education` détient profil, classe et données scolaires ; les autres services conservent uniquement les identifiants d’acteurs nécessaires.
- `sessions` conserve les champs métier existants de session et ajoute un `meetUrl` publiable côté frontend ainsi que l’identifiant d’événement Calendar interne. Les refresh tokens Google ne sont jamais renvoyés dans une réponse API.
- Les endpoints de sessions conservent les opérations actuellement exposées (`/sessions`, inscription, invitation, réponse, statut et feedback) et leurs invariants. Les noms/champs des DTOs suivent les types de `packages/shared/src/sessions.ts`.
- Un importateur versionné lit l’état PostgreSQL `teachme_state`, conserve les identifiants et relations métier, répartit les données entre les bases propriétaires, produit un rapport d’anomalies et peut être relancé sans créer de doublons. Les mots de passe ne restent pas un moyen d’authentification après la bascule Google.

### Architecture
```mermaid
graph LR
  UI[React] --> GW[Spring API Gateway]
  GW --> AU[Auth service]
  GW --> ED[Education service]
  GW --> SS[Sessions service]
  AU --> DA[(PostgreSQL Auth)]
  ED --> DE[(PostgreSQL Education)]
  SS --> DS[(PostgreSQL Sessions)]
  SS -->|REST autorisation et classes| ED
  AU -->|OIDC| GO[Google]
  SS -->|OAuth Calendar et événements Meet| GC[Google Calendar]
  AU --> MQ[RabbitMQ outbox]
  ED --> MQ
  SS --> MQ
```

### Structure de fichiers proposée
- `apps/backend-java/pom.xml` : parent Maven ; modules `gateway-service`, `auth-service`, `education-service`, `sessions-service`, `platform-contracts` (enveloppes d’événements/erreurs seulement) et `migration-tool`.
- Chaque service suit `com.teachme.<service>` avec packages `controller`, `service`, `repository`, `domain`, `dto`, `security`, `config` et `messaging` lorsque requis ; Flyway et tests vivent dans le module propriétaire.
- `apps/backend-java/Dockerfile`, `apps/backend-java/compose.yaml`, `../../apps/backend-java/.env` et une documentation de lancement : images multi-stage, passerelle, services, bases PostgreSQL indépendantes et RabbitMQ. Les secrets Google, JWT et chiffrement sont injectés à l’exécution.
- Adapter `apps/frontend/src/components/auth/AuthScreen.tsx`, `apps/frontend/src/components/auth/useAuthActions.ts` et `apps/frontend/src/lib/httpClient.ts` au parcours Google ; adapter `apps/frontend/src/features/sessions/SessionsView.tsx` pour connecter Calendar puis ouvrir le lien Meet, en retirant l’usage WebRTC de ce parcours.

### Risques et mesures
- La répartition d’un JSON historique entre plusieurs bases peut révéler des enregistrements incomplets : import en mode rapport, conservation des IDs, contraintes Flyway et validation des comptes/relations avant bascule.
- Les appels externes Google et les transactions inter-services ne sont pas atomiques : outbox, clés d’idempotence, retries bornés et états d’erreur visibles pour l’organisateur.
- Plusieurs instances peuvent traiter la même session planifiée : transitions idempotentes protégées en base et tests de concurrence ; aucun scheduler ne dépend uniquement de l’état mémoire d’un processus.
- Les secrets OAuth et tokens Calendar nécessitent des variables/secrets de déploiement, chiffrement au repos, scopes minimaux, révocation et absence de journalisation des tokens.

# Testing

### Validation
- Tests unitaires et d’intégration JUnit/Spring pour chaque service ; PostgreSQL et RabbitMQ réels en tests d’intégration via Testcontainers.
- Tests de contrat sur les routes et DTOs consommés par `apps/frontend/src/lib/httpClient.ts`, avec contrôle des statuts HTTP, cookies, CSRF et refus des rôles non autorisés.
- Tester le parcours OIDC avec des claims simulés, les comptes existants liés par email vérifié, l’inscription élève en attente et l’impossibilité d’obtenir un rôle ONG/superadmin par inscription.
- Tester avec Google Calendar simulé la création, mise à jour et reprise idempotente d’événement ; absence de consentement ou erreur Google doit empêcher l’exposition d’un lien invalide.
- Reprendre les scénarios de `teachmeService.sessions.test.ts` : classes ciblées, visibilité des participants, tirage et fermeture des inscriptions, chevauchements, capacité, fin automatique et feedback.
- Tester l’import sur un jeu `teachme_state` représentatif, vérifier les comptes/relationnels importés, les anomalies rapportées et la relance sans doublons.
- Vérifier `mvn verify`, les health checks et le démarrage des services/infrastructures via Docker Compose ; documenter les identifiants OAuth et redirect URIs à configurer pour tester Google réel.

# Delivery Steps

### ✓ Step 1: Créer le socle Maven multi-service et le lancement Docker
Le réacteur Maven et l’environnement Docker démarrent la passerelle, les trois services et leurs dépendances de développement.
- Ajouter le parent Maven Java 21 / Spring Boot 3 dans `apps/backend-java/pom.xml`, avec modules gateway, auth, education, sessions et contrats techniques partagés.
- Créer les applications Spring minimales, health checks et routage de la passerelle pour les préfixes `/api`.
- Ajouter `apps/backend-java/Dockerfile` multi-stage et `compose.yaml` avec bases PostgreSQL séparées, RabbitMQ, health checks et configuration par environnement.
- Définir Flyway, format d’erreur, validation commune et conventions de tests sans partager les entités métier entre services.

### ✓ Step 2: Implémenter identité Google et onboarding contrôlé
Les comptes se connectent par Google et les nouveaux élèves ne gagnent aucun accès avant validation ONG.
- Ajouter OIDC, validation de l’identité Google, liaison sécurisée des profils existants par adresse vérifiée, cookie de session, CSRF, CORS et contrôles de rôles dans `auth-service`.
- Ajouter les migrations Flyway d’identité, la consultation du profil courant et les parcours d’inscription élève en attente ; interdire l’auto-attribution des rôles privilégiés.
- Adapter `AuthScreen.tsx`, `useAuthActions.ts` et `httpClient.ts` pour remplacer login/mot de passe et vérification locale par le retour Google et l’inscription contrôlée.
- Tester les callbacks, comptes inconnus/existants, statuts en attente, cookie sécurisé et refus d’accès.

### * Step 3: Migrer les domaines scolaires et administratifs
`education-service` fournit les fonctions de classes, profils, administration et cours sur son modèle relationnel.
- Implémenter les entités, repositories, services et contrôleurs pour classes, profils/avancement, administration, cours et programmes officiels, avec autorisation par rôle et validation des entrées.
- Préserver les endpoints et formes de réponses frontend, ainsi que les fonctions de stockage de fichiers nécessaires aux cours et programmes.
- Ajouter les migrations Flyway et la première tranche de conversion des données historiques vers la base Education.
- Tester les permissions, filtres par classe, uploads/accès aux fichiers et contrats consommés par `httpClient.ts`.

###   Step 4: Migrer communauté, évaluations et ressources
Les fonctionnalités de communauté, d’évaluation et de ressources TeachMe sont disponibles dans `education-service` avec leurs règles métier actuelles.
- Implémenter publications, commentaires, réactions, quiz/événements, propositions publiques, votes/élections et évaluations des élèves selon les routes existantes.
- Implémenter bibliothèque, dossiers, bulletins et ressources officielles, en conservant les contrôles d’accès et le chiffrement des contenus sensibles.
- Émettre les événements asynchrones requis via RabbitMQ et transactional outbox ; appliquer idempotence, pagination et limitation des écritures.
- Ajouter les migrations Flyway et tests métier/contrat pour les cas publics, privés, rôles ONG et élèves.

###   Step 5: Implémenter sessions et création Google Meet
Les sessions conservent leurs règles TeachMe et ouvrent un Meet créé sur le calendrier Google de l’animateur.
- Implémenter dans `sessions-service` planification, chevauchements, inscriptions, invitations, sélection, visibilité, statuts, feedback et transitions automatiques avec protection contre traitements concurrents.
- Ajouter l’autorisation Calendar explicite de l’animateur, stockage chiffré du refresh token, création d’événement Meet idempotente et gestion des erreurs/révocations Google.
- Utiliser REST pour vérifier identité/classes et publier les événements non bloquants via RabbitMQ ; persister l’URL Meet sans exposer de secrets.
- Adapter `SessionsView.tsx` pour connecter Calendar et ouvrir Meet à la place du parcours WebRTC ; tester règles existantes, concurrence et appels Calendar simulés.

###   Step 6: Importer l’état historique et valider la bascule API
L’ensemble des données existantes est importable une seule fois et le frontend peut utiliser la nouvelle plateforme depuis Docker.
- Compléter `migration-tool` pour lire `teachme_state`, distribuer les données Auth/Education/Sessions, préserver identifiants et références, rapporter les anomalies et supporter une exécution répétée sans doublons.
- Vérifier la parité des routes `/api` et des DTOs avec le frontend, ainsi que les appels interservices REST et la livraison/idempotence des événements RabbitMQ.
- Ajouter les scénarios d’intégration couvrant les parcours complets Google, inscription/validation, domaines TeachMe et planification/Meet.
- Vérifier `mvn verify` et le lancement Compose avec des secrets externes documentés ; confirmer que l’absence de credentials Google est expliquée et n’entraîne jamais de secrets factices en production.