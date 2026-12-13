# Site client StockPro

## Backend setup

Apply the Django migrations from `backend` with `python manage.py migrate` before starting the API. Set `STOREFRONT_PUBLIC_URL` to the deployed client site origin so the mobile app can show the public store link. Set the `STOREFRONT_API_BASE` environment variable when starting the client server; `/config.js` exposes it to the browser.

Site web statique sans dépendance d’exécution. Il consulte les routes publiques de l’API Django et transmet les commandes au backend.

## Développement

1. Démarrer l’API Django sur `http://localhost:8000`.
2. Depuis ce dossier, lancer `npm run dev`.
3. Ouvrir `http://127.0.0.1:4174`.

Pour une autre adresse d’API, définir `STOREFRONT_API_BASE` dans l’environnement du serveur client. Le backend peut recevoir `STOREFRONT_PUBLIC_URL` pour afficher l’adresse publique dans l’application mobile.

Les commandes sont enregistrées comme commandes en ligne avec paiement à la livraison ou au retrait. Aucune donnée de carte bancaire n’est demandée ni stockée.
