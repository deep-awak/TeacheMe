# TeachMe frontend

## Déploiement GitHub Pages

Le site est publié automatiquement par GitHub Actions à chaque push sur `main`. Le workflow peut aussi être lancé manuellement depuis l’onglet **Actions**.

Avant le premier déploiement :

1. Dans **Settings → Secrets and variables → Actions**, créer le secret `API_TEACHME_READ_TOKEN`. Utiliser un token à lecture seule avec accès au dépôt privé `deep-awak/api_teachme`; il sert uniquement à récupérer les types et schémas partagés nécessaires à la compilation.
2. Dans **Settings → Pages**, choisir **GitHub Actions** comme source de publication.
3. Vérifier que les workflows sont autorisés dans **Settings → Actions → General**.

Le site sera disponible à l’adresse `https://deep-awak.github.io/TeacheMe/`. Les fichiers frontend et les images utilisent le chemin `/TeacheMe/` prévu pour ce dépôt.

### Backend

Le déploiement GitHub Pages ne publie que le frontend. L’API, la base de données, l’authentification et les fonctions qui chargent les données exigent un backend déployé séparément.

Après avoir déployé l’API, définir la variable de dépôt `VITE_API_BASE_URL` dans **Settings → Secrets and variables → Actions**. Sa valeur doit être l’origine HTTPS de l’API suivie de `/api`, par exemple `https://api.example.org/api`. Sans cette variable, l’application utilise `/api` sur le domaine GitHub Pages et les fonctions nécessitant le backend ne seront pas disponibles.

Le workflow vérifie maintenant cette variable et bloque le déploiement Pages si elle est absente ou mal formée. Cela évite de publier une interface qui enverrait ses requêtes API vers GitHub Pages.

Pour permettre l’inscription et la connexion Google, configure aussi côté backend `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` et `GOOGLE_OAUTH_REDIRECT_URI` avec l’URL callback du backend, par exemple `https://api.example.org/api/auth/google/callback`. Configure CORS avec l’origine du site Pages (`https://deep-awak.github.io`, sans `/TeacheMe`). Sans identifiants OAuth côté backend, l’API répond `503` et l’authentification Google reste indisponible.