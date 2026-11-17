# TeachMe : Livre du projet

**Plateforme collaborative d'apprentissage entre pairs pour les étudiants bénéficiaires d'une ONG**

- Version : 1.0 (brouillon de travail)
- Date : 16 novembre 2026
- Responsable fonctionnel : superadmin de l'ONG (responsable de la vie étudiante)
- Développement : bénévole, développeur solo (approche de développement assistée par IA)
- Livraison MVP visée : samedi 21 novembre 2026

Les points marqués **[À TRANCHER]** sont des décisions non figées ou à confirmer. Chacun comporte une recommandation.

---

## 1. Présentation et objectifs

TeachMe permet aux étudiants de s'entraider à distance et en temps réel. Chaque étudiant peut être tour à tour **animateur** (il maîtrise une matière et anime une session) ou **apprenant** (il a besoin d'aide sur un sujet).

**Objectifs**
- Briser l'isolement scolaire des étudiants vivant dans des villages éloignés.
- Offrir un soutien pédagogique accessible sans barrière géographique.
- Favoriser la solidarité étudiante par l'apprentissage actif.
- Permettre à l'ONG de suivre l'engagement et la progression des bénéficiaires.

---

## 2. Périmètre

### 2.1 MVP (livraison samedi 21 novembre)
1. Inscription, connexion et profil par email.
2. Gestion des foyers et des comptes bénéficiaires (un compte unique par étudiant).
3. Classes et cours rattachés aux classes.
4. Bibliothèque personnelle privée (cours, exercices, solutions) avec upload de fichiers PDF, Office et vidéos.
5. Planification de sessions (matière, thème, date, heure, nombre de places de 5 à 10, participants tirés au hasard).
6. Session Live minimale : visio WebRTC entre participants et partage d'écran réservé à l'animateur.
7. Feedback après session (avis et note sur l'animateur).
8. Dépôt du bulletin scolaire chiffré, visible uniquement par le superadmin.
9. Interface responsive (ordinateur en priorité, téléphone toléré).
10. Mode local : application accessible sur le réseau Wi-Fi local via le PC serveur.

**[À TRANCHER]** Tableau blanc et enregistrement des sessions : **recommandation** de les placer en phase 2 si le temps manque. Un Live fonctionnel passe avant le tableau blanc.

### 2.2 Phase 2
- Tableau blanc temps réel.
- Enregistrement des sessions et publication par le superadmin.
- Modération de la bibliothèque publique (publication après validation).
- Statistiques et exports (notes, redoublements, moyennes par classe).
- PWA installable avec ressources disponibles hors ligne.
- Sanctions automatiques (signalements multiples).

### 2.3 Hors périmètre
- Paiement, facturation et abonnement.
- Application mobile native.
- Traduction automatique des contenus.
- Intégration avec le système scolaire officiel.

---

## 3. Acteurs et rôles

| Rôle | Description | Droits principaux |
|---|---|---|
| **Superadmin** | Responsable de la vie étudiante de l'ONG. Profil unique. | Valide les comptes, modère les publications, publie les sessions, sanctionne ou exclut, consulte les bulletins, accède aux statistiques. |
| **Étudiant bénéficiaire** | Inscrit avec l'email de son foyer, compte personnel unique. | Gère sa bibliothèque, crée et rejoint des sessions, dépose son bulletin, laisse des avis. |
| **Étudiant externe** | Toute personne inscrite avec son propre email pour élargir la communauté. | Mêmes droits que le bénéficiaire, sans accès au bulletin. |
| **Créateur de session** | Étudiant qui anime une session. | Choisit le nombre de places (5 par défaut, maximum 10), contrôle le partage d'écran. |

---

## 4. Règles de gestion

### 4.1 Inscription et comptes
- RG-01 : Inscription par email et mot de passe.
- RG-02 : Un email de foyer peut être partagé par plusieurs bénéficiaires, mais chaque étudiant crée son **propre compte** avec un identifiant unique.
- RG-03 : **[À TRANCHER]** Le superadmin valide les comptes bénéficiaires ? **Recommandation** : validation manuelle pour les bénéficiaires, inscription libre pour les externes.
- RG-04 : Chaque étudiant est rattaché à une classe.

### 4.2 Bibliothèque
- RG-05 : Chaque étudiant dispose d'une bibliothèque **privée** (cours, exercices, solutions).
- RG-06 : Un étudiant peut partager une ressource avec des amis, sans passer par le superadmin.
- RG-07 : Une publication **publique** passe par la validation du superadmin.
- RG-08 : Formats acceptés : PDF, Office (docx, pptx, xlsx), vidéos de 5 à 10 minutes.
- RG-09 : Un cours appartient à une classe.

### 4.3 Sessions Live
- RG-10 : Une session comporte un thème, une matière, une date, une heure et un nombre de places (5 par défaut, 10 maximum).
- RG-11 : Les participants sont tirés au hasard parmi les inscrits.
- RG-12 : Seul l'animateur peut partager son écran. Il peut accorder l'autorisation à un participant.
- RG-13 : À la fin, chaque participant laisse un avis et une note sur l'animateur.

### 4.4 Sanctions
- RG-14 : Un étudiant peut être sanctionné ou exclu par le superadmin (retards répétés, absences, comportement non sérieux).
- RG-15 : Les signalements alimentent le dossier de l'étudiant. Le superadmin décide.

### 4.5 Bulletins et données scolaires
- RG-16 : Le bulletin est déposé dans le profil de l'étudiant.
- RG-17 : Il est visible **uniquement** par le superadmin.
- RG-18 : Les bulletins sont **chiffrés** au niveau applicatif.
- RG-19 : L'historique des bulletins est conservé (notes par période, redoublements).

---

## 5. Exigences fonctionnelles détaillées

| ID | Module | Exigence | Priorité |
|---|---|---|---|
| EF-01 | Auth | Inscription, connexion, déconnexion, réinitialisation du mot de passe | MVP |
| EF-02 | Profil | Édition du profil, rattachement à une classe | MVP |
| EF-03 | Admin | Validation des comptes, gestion des classes | MVP |
| EF-04 | Bibliothèque | Upload, consultation, téléchargement, suppression de ses fichiers | MVP |
| EF-05 | Bibliothèque | Partage entre amis | MVP |
| EF-06 | Sessions | Création, modification, annulation d'une session | MVP |
| EF-07 | Sessions | Inscription aux sessions et tirage au sort | MVP |
| EF-08 | Live | Salle vidéo, micro, caméra, partage d'écran (animateur) | MVP |
| EF-09 | Feedback | Avis et note après session | MVP |
| EF-10 | Bulletins | Dépôt chiffré, consultation superadmin | MVP |
| EF-11 | Publication | Demande de publication, validation, publication dans un cours | Phase 2 |
| EF-12 | Live | Tableau blanc temps réel | Phase 2 |
| EF-13 | Live | Enregistrement et archivage des sessions | Phase 2 |
| EF-14 | Statistiques | Tableau de bord, exports CSV, rapport mensuel | Phase 2 |
| EF-15 | Sanctions | Signalements et exclusion | Phase 2 |
| EF-16 | Mode local | Accès depuis le Wi-Fi local via le PC serveur | MVP |
| EF-17 | PWA | Installation et accès hors ligne aux ressources téléchargées | Phase 2 |

---

## 6. Exigences non fonctionnelles

- **Performance** : pages légères, chargement initial inférieur à 3 secondes sur un Wi-Fi partagé.
- **Bande passante** : vidéos compressées, téléchargement à la demande, pas de chargement automatique.
- **Compatibilité** : navigateurs récents (Chrome, Firefox, Edge), ordinateur en priorité, téléphone toléré.
- **Langue** : interface en français. Multilinguisme non prévu au MVP.
- **Disponibilité** : mode local accessible à tout moment si le PC serveur reste allumé 24h/24.
- **Sécurité** : mots de passe hachés (argon2 ou bcrypt), sessions par cookies httpOnly, HTTPS en production, contrôle d'accès par rôle sur chaque route.
- **Confidentialité** : minimisation des données, bulletins chiffrés, aucune donnée scolaire exposée aux autres étudiants.
- **Conformité** : principes du RGPD (finalité, minimisation, droit d'accès et de suppression). Consentement explicite des étudiants mineurs ou de leur représentant à l'inscription.
- **Sauvegardes** : sauvegarde quotidienne de la base et des fichiers.

---

## 7. Architecture technique et justification des choix

| Couche | Technologie | Justification |
|---|---|---|
| Langage | **TypeScript** (front et back) | Un seul langage partout, typage qui détecte les erreurs tôt, bon accompagnement par les outils d'IA. |
| Runtime serveur | **Node.js** | Entrées/sorties asynchrones adaptées au temps réel et aux connexions simultanées. Choix d'apprentissage et de spécialisation du développeur. |
| Framework API | **Express** | Simple, très documenté, facile à prendre en main pour un développeur solo. |
| Temps réel | **Socket.IO** | Reconnexion automatique, fiable sur les réseaux instables, simple à utiliser. Sert à la signalisation WebRTC et au tableau blanc. |
| Visio | **WebRTC** (natif, sans service payant) | Gratuit, pas de dépendance à un fournisseur, données échangées directement entre participants. |
| Front-end | **React** avec **Vite** | Application rapide et simple. Pas de rendu serveur requis pour une plateforme connectée. |
| Style | **Tailwind CSS** + **shadcn/ui** | Interface propre et rapide à produire, composants accessibles. |
| Base de données | **PostgreSQL** | Robuste, gratuit, relations complexes (classes, cours, sessions, foyers). |
| ORM | **Prisma** | Migrations gérées, typage automatique, accélère le développement. |
| Stockage des fichiers | **Cloudflare R2** (production) ; disque local (développement et mode local) | Compatible S3, sans frais de sortie de bande passante. **[À TRANCHER]** voir section 11. |
| Chiffrement des bulletins | AES-256-GCM au niveau applicatif, clé dans une variable d'environnement | Les bulletins restent illisibles même en cas de fuite de la base. |
| Authentification | Sessions avec cookies httpOnly ou JWT court | Standard, simple à sécuriser. |

### 7.1 Serveur TURN
Le WebRTC direct échoue lorsque l'un des participants est derrière un pare-feu strict ou un réseau mobile restrictif. Un serveur **TURN** relaie alors le flux. **[À TRANCHER]** Le choix dépend du coût. **Recommandation** : utiliser un STUN public pour le développement et le mode local (où les participants sont sur le même réseau). Ajouter un TURN (coturn auto-hébergé ou service gratuit à quota) pour la production en ligne, et prévoir la consommation de bande passante.

---

## 8. Environnements et déploiement

| Environnement | Base de données | Serveur | Stockage fichiers | Accès |
|---|---|---|---|---|
| **Développement** | PostgreSQL local sur le PC | Node/Express local | Disque local (Drive gratuit pour les tests) | localhost |
| **Mode local (LAN)** | PostgreSQL local sur le PC serveur, allumé 24h/24 | Node/Express sur le PC serveur | Disque du PC serveur | Wi-Fi local des foyers |
| **Production en ligne** | **Neon** (PostgreSQL géré) | Hébergeur Node.js **[À TRANCHER]** | Cloudflare R2 ou Drive premium **[À TRANCHER]** | Internet, HTTPS |

**Points de vigilance**
- Deux bases (locale et Neon) doivent avoir le même schéma. Les migrations Prisma sont appliquées aux deux environnements à chaque livraison.
- Le PC serveur doit rester allumé et connecté. Prévoir une procédure de redémarrage automatique.
- Les données de la base locale et de Neon ne sont pas synchronisées automatiquement. Définir qui fait foi et comment se fait la reprise.

---

## 9. Modèle de données (vue d'ensemble)

Entités principales :
- `Utilisateur` (id, email, mot de passe haché, rôle, statut de validation, classe)
- `Foyer` (email de foyer, liste des utilisateurs rattachés)
- `Classe` (nom, niveau)
- `Cours` (titre, matière, classe)
- `Ressource` (fichier, type, propriétaire, visibilité privée, partagée, publique)
- `PartageRessource` (ressource, destinataire)
- `Session` (animateur, matière, thème, date, heure, nombre de places)
- `Inscription` (session, utilisateur, statut, tirage)
- `Feedback` (session, auteur, animateur, note, commentaire)
- `Bulletin` (utilisateur, période, contenu chiffré, date de dépôt)
- `Signalement` (auteur, cible, motif, date)
- `Sanction` (utilisateur, type, motif, décision du superadmin, date)

---

## 10. Sécurité et confidentialité

- Contrôle d'accès vérifié côté serveur sur chaque route, jamais uniquement côté interface.
- Bulletins chiffrés, déchiffrés uniquement pour le superadmin authentifié.
- Fichiers privés accessibles uniquement par leur propriétaire et les destinataires de partage (URL signées à durée limitée).
- Journalisation des accès aux bulletins.
- Limitation du débit sur la connexion et l'inscription.
- Clés de chiffrement et secrets hors du code source (variables d'environnement, jamais dans GitHub).
- Enregistrement vidéo : consentement explicite affiché avant la session.

---

## 11. Risques et points à trancher

| # | Sujet | Risque | Recommandation |
|---|---|---|---|
| R-01 | **Stockage des fichiers** : Drive premium illimité ou Cloudflare R2 ? | L'API Google Drive impose une authentification par compte, des quotas et une dépendance à Google. Une bibliothèque partagée et modérée est difficile à garantir. | Cloudflare R2 pour la production, disque local pour le mode LAN. Confirmer avant de coder l'upload. |
| R-02 | **Délai de livraison** : samedi 21 novembre pour un développeur solo | Périmètre trop large. | Livrer le MVP (section 2.1). Reporter tableau blanc, enregistrement et statistiques. |
| R-03 | **Serveur TURN** non défini | Visio impossible pour certains réseaux. | STUN en développement, TURN avant la production. |
| R-04 | **Hébergement du serveur Node** en ligne | Pas encore choisi. | Render ou Railway (offres gratuites ou à faible coût), à comparer. |
| R-05 | **Deux bases** locale et Neon | Divergence des données. | Migrations Prisma systématiques, sauvegardes croisées. |
| R-06 | **PC serveur** éteint ou déconnecté | Mode local indisponible. | Onduleur, redémarrage automatique, surveillance simple. |
| R-07 | **Mineurs et données scolaires** | Exigences RGPD et consentement. | Consentement signé au dépôt du bulletin, mention claire de la finalité. |
| R-08 | **Maintenance** par un seul développeur | Dépendance à une personne. | Documentation dans le dépôt GitHub, README d'installation, commentaires clairs. |
| R-09 | **Code généré par IA** | Failles de sécurité ou code difficile à relire. | Revue systématique des routes de sécurité, tests sur les contrôles d'accès. |

---

## 12. Étapes de développement

Chaque étape se termine par un critère de validation. Les étapes 1 à 12 composent le MVP.

**Étape 1 : Créer le dépôt GitHub**
- Créer le dépôt `teachme` (privé), ajouter un `.gitignore` (Node, fichiers `.env`, uploads).
- Structure monorepo : `apps/api` (Express), `apps/web` (React), `packages/shared` (types partagés).
- Premier commit et README initial.
- *Validation* : le dépôt est cloné sur le PC et la structure est en place.

**Étape 2 : Initialiser le projet TypeScript**
- Configurer TypeScript, ESLint et Prettier.
- Créer le squelette Express (une route `/api/sante`).
- Créer le squelette React avec Vite.
- *Validation* : `npm run dev` lance le front et le back.

**Étape 3 : Mettre en place PostgreSQL et Prisma**
- Créer la base locale `teachme_dev`.
- Initialiser Prisma, écrire le schéma (section 9), créer la première migration.
- Créer un script de seed (un superadmin, quelques classes).
- *Validation* : la migration s'applique sans erreur et le seed insère les données.

**Étape 4 : Authentification et comptes**
- Inscription et connexion, hachage des mots de passe.
- Cookies httpOnly, middleware de rôle (superadmin, étudiant).
- Validation manuelle des comptes bénéficiaires par le superadmin.
- *Validation* : un étudiant non validé ne peut pas accéder aux fonctionnalités.

**Étape 5 : Foyers, classes et profils**
- Rattachement à une classe, édition du profil.
- Contrôle : deux comptes peuvent partager un même email de foyer, mais l'identifiant est unique.
- *Validation* : deux bénéficiaires du même foyer ont des comptes distincts.

**Étape 6 : Bibliothèque privée et partage**
- Upload (PDF, Office, vidéo), limite de taille, vérification du type MIME.
- Stockage local en développement, abstraction pour basculer vers R2.
- Partage entre amis, URL signées.
- *Validation* : un fichier privé n'est jamais accessible à un tiers.

**Étape 7 : Cours et classes**
- Création de cours rattachés à une classe, ajout de ressources.
- *Validation* : un étudiant voit uniquement les cours de sa classe.

**Étape 8 : Sessions et inscriptions**
- Création de session (matière, thème, date, heure, places de 5 à 10).
- Inscription et tirage au sort aléatoire des participants.
- *Validation* : le tirage respecte le nombre de places et ne désigne que des inscrits.

**Étape 9 : Live (WebRTC et signalisation Socket.IO)**
- Serveur de signalisation Socket.IO (rejoindre une salle, échanger les offres et réponses SDP).
- Flux vidéo et audio entre participants, maillage limité à 10 personnes.
- Partage d'écran réservé à l'animateur, avec autorisation accordée à un participant.
- *Validation* : cinq participants se voient et s'entendent sur deux réseaux différents.

**Étape 10 : Feedback**
- Avis et note après la session, un seul avis par participant.
- *Validation* : un avis ne peut être posté qu'après la fin de la session.

**Étape 11 : Bulletins chiffrés**
- Dépôt du bulletin, chiffrement AES-256-GCM avant écriture en base.
- Consultation réservée au superadmin, journalisation des accès.
- *Validation* : un étudiant ne peut pas lire son propre bulletin via l'API, et le contenu en base est illisible sans la clé.

**Étape 12 : Interface React (shadcn/ui et Tailwind)**
- Écrans : inscription, connexion, profil, bibliothèque, sessions, salle Live, feedback, bulletins (admin).
- Mise en page responsive.
- *Validation* : parcours complet utilisable sur ordinateur et téléphone.

**Étape 13 : Mode local (LAN)**
- Build du front servi par Express sur le PC serveur, accessible sur le Wi-Fi local (adresse IP fixe).
- Test depuis un second appareil sur le même réseau.
- *Validation* : un appareil du réseau local accède à la plateforme sans Internet.

**Étape 14 : Recette MVP et correctifs**
- Tests manuels des parcours, tests automatisés sur les contrôles d'accès.
- *Validation* : liste des critères de la section 13 entièrement cochée.

**Étape 15 : Déploiement en ligne**
- Base Neon, migrations Prisma, variables d'environnement, HTTPS.
- Hébergement du serveur Node et du front.
- *Validation* : la plateforme est accessible depuis Internet et les migrations sont à jour.

**Étape 16 : Documentation et livraison**
- README d'installation, guide utilisateur simple pour le superadmin, procédure de sauvegarde.
- *Validation* : une personne tierce peut relancer le projet en suivant le README.

**Phase 2 (après livraison)** : tableau blanc (EF-12), enregistrement des sessions (EF-13), publication et modération (EF-11), statistiques et exports (EF-14), sanctions (EF-15), PWA (EF-17), serveur TURN production.

---

## 13. Critères d'acceptation du MVP

- [ ] Un étudiant s'inscrit, est validé par le superadmin et accède à la plateforme.
- [ ] Deux bénéficiaires d'un même foyer ont des comptes distincts.
- [ ] Un étudiant gère sa bibliothèque privée ; personne d'autre ne peut la voir.
- [ ] Une session est créée avec 5 à 10 places, les participants sont tirés au sort.
- [ ] La visio fonctionne entre cinq participants ; l'animateur seul partage son écran.
- [ ] Un avis est laissé après la session.
- [ ] Un bulletin est déposé, chiffré, et visible uniquement par le superadmin.
- [ ] La plateforme fonctionne sur le réseau Wi-Fi local sans Internet.
- [ ] La plateforme est accessible en ligne en HTTPS.
- [ ] Le README permet d'installer le projet.

---

## 14. Glossaire

- **Animateur** : étudiant qui crée et anime une session.
- **Foyer** : ensemble des bénéficiaires partageant un même email.
- **Live** : session vidéo en temps réel.
- **WebRTC** : technologie de communication vidéo directe entre navigateurs.
- **STUN / TURN** : serveurs qui aident à établir la connexion WebRTC (TURN relaie le flux si la connexion directe échoue).
- **Signalisation** : échange des informations nécessaires à l'établissement de la connexion vidéo.
- **MVP** : version minimale livrable, qui contient le cœur de la valeur.
