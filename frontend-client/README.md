# Site client StockPro

## Backend setup

Apply the Django migrations from `backend` with `python manage.py migrate` before starting the API. Set `STOREFRONT_PUBLIC_URL` to the deployed client site origin so the mobile app can show the public store link. Set the `STOREFRONT_API_BASE` environment variable when starting the client server; `/config.js` exposes it to the browser.

Site web statique sans dépendance d’exécution. Il consulte les routes publiques de l’API Django et transmet les commandes au backend.

## Développement

1. Appliquer les migrations depuis `backend` avec `python manage.py migrate`.
2. Démarrer l’API Django sur `http://localhost:8000`.
3. Depuis ce dossier, lancer `npm run dev`.
4. Ouvrir `http://127.0.0.1:4174`.

Pour une autre adresse d’API, définir `STOREFRONT_API_BASE` dans l’environnement du serveur client. Le serveur injecte l’adresse dans `/config.js`, sans l’intégrer aux fichiers de l’application. Configurer `STOREFRONT_PUBLIC_URL` dans le backend avec l’origine du site client et l’ajouter à `CORS_ALLOWED_ORIGINS` si les deux valeurs diffèrent.

Les mesures d’audience ne sont enregistrées qu’après accord facultatif. Pour passer une commande, le client doit accepter les conditions et fournir ses coordonnées. Le paiement se règle avec la boutique à la livraison ou au retrait; aucune donnée bancaire n’est demandée ni stockée.
