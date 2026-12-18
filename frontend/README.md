# App Gestion Stock — Frontend React Native

Frontend mobile (React Native CLI + TypeScript) pour le backend Django
[`app_gestion_stock`](https://github.com/drbynz0/app_gestion_stock). Application
professionnelle, sécurisée, **white-label** : la même codebase peut être
déployée pour plusieurs sociétés différentes, chacune avec son propre
backend, son propre nom et ses propres couleurs.

## 1. Ce qui est livré

Architecture complète et fonctionnelle :

- **Authentification** sécurisée (token stocké dans le Keychain/Keystore, jamais en clair), écran de connexion, mot de passe oublié (code par e-mail), verrouillage par société.
- **Onboarding / White-label** : premier lancement → saisie du nom de la société et de l'URL du serveur (`SetupScreen`), persistée sur l'appareil. Pour un build figé par client, voir §5.
- **Navigation** complète : Drawer principal + Stack par module, avec menu qui s'adapte automatiquement au rôle (Admin / Vendeur) et aux privilèges.
- **RBAC** (contrôle d'accès) : `usePermissions()` + `<PermissionGate>` masquent les actions selon `user_type` et `SellerPrivileges` (15 permissions granulaires gérées par l'admin dans "Équipe & permissions").
- **Thème** piloté par la société (couleur primaire/secondaire, logo).
- **Module Produits & Catégories** : entièrement fonctionnel (liste, recherche, détail, création/édition avec upload photo, suppression) — c'est le module de référence à suivre pour étoffer les autres.
- **Tous les autres modules du backend** ont un écran fonctionnel (liste + formulaire + détail quand pertinent) : Commandes clients (avec paiements échelonnés), Commandes fournisseurs, Clients, Fournisseurs, Factures (clients/fournisseurs), Promotions, **Bons de livraison (génération automatique depuis une commande client, voir §2bis)**, Historique, Équipe & permissions, Profil, Paramètres.

## 2bis. Génération automatique du bon de livraison

Depuis `InternalOrderDetailScreen`, un bouton **"Générer un bon de
livraison"** apparaît dès qu'une commande client est `completed` ou
`toPay`. Il navigue vers `DeliveryNoteFormScreen` (cross-stack, via le
Drawer) avec l'`orderId` en paramètre :

- Le numéro de commande, le nom du client et les articles sont copiés automatiquement depuis la commande (verrouillés en lecture seule pour garantir la cohérence commande ↔ livraison).
- L'adresse de livraison est récupérée depuis la fiche client liée (`customers/<id>/`) — modifiable si besoin (ex. adresse de livraison différente de l'adresse de facturation).
- Le numéro de bon est généré côté client (`generateReference('BL')`, voir `src/utils/orderNumber.ts`) mais reste éditable si votre société a sa propre numérotation.
- Le formulaire reste aussi utilisable en **saisie 100% manuelle** (sans commande liée) via le sélecteur "Générer depuis une commande client" présent en haut de l'écran, ou en cliquant sur le chip "Détacher la commande" une fois une commande choisie.


## 2. Vérification effectuée contre le backend réel

Le code de ce frontend a été écrit après lecture **ligne à ligne** du
dépôt backend (modèles, serializers, urls.py, views.py de chaque app
Django). Points importants à connaître :

- Les routes ne suivent **pas** un style REST uniforme d'une app à l'autre (ex. `/api/products/list/`, `/api/products/create/`... vs `/api/suppliers/` en DRF router classique). C'est le reflet du backend existant — voir `src/api/endpoints.ts` qui documente chaque route.
- `/api/login-app/` (utilisé par le mobile) ne renvoie qu'un `{ token }`. Le profil complet (rôle, privilèges) est récupéré ensuite via `/api/profile/`.
- Il n'y a **pas d'endpoint `/logout/`** côté backend (auth par token DRF sans session serveur) : la déconnexion supprime simplement le token local.
- `order_num`, `status`, `total_price`, `total_paid`, `remaining_price` sont des champs **requis sans valeur par défaut** sur les commandes (internes et externes) : le frontend les calcule/génère lui-même (`src/utils/orderNumber.ts`) car le backend ne le fait pas.
- Le formulaire de promotion envoie `product_name` et `product_category` en plus de `product_id` (champs "plats" côté modèle `Discount`, pas de ForeignKey).
- Upload d'image produit : les fichiers sont envoyés **dans la même requête multipart** que les champs texte du produit (`POST/PUT /products/create|update/`), il n'y a pas d'endpoint séparé pour les images.

**Recommandation avant mise en production** : faites un passage de
validation manuelle (ou avec Postman/Insomnia) sur chaque endpoint avec
un vrai serveur backend lancé, en particulier les apps que je n'ai pas
pu vérifier à 100 % en profondeur (`factures`, `activities`) — leurs
`views.py` n'ont été qu'entr'aperçues. Un simple `curl` ou test Jest sur
`src/api/services/*.ts` suffit à sécuriser ce point rapidement.

## 3. Prérequis

- Node.js ≥ 18
- Un environnement React Native CLI fonctionnel (Android Studio + SDK pour Android, Xcode pour iOS) — voir le [guide officiel](https://reactnative.dev/docs/set-up-your-environment) et sélectionner **React Native CLI**, pas Expo.
- Un backend `app_gestion_stock` lancé et accessible (local ou déployé).

## 4. Installation

Ce livrable contient uniquement le **code source** (`src/`, `App.tsx`,
fichiers de config) — pas les dossiers natifs `android/` et `ios/`
(générés automatiquement, volumineux, et dépendants de votre version
exacte de React Native/Xcode/Android Studio). Pour démarrer :

```bash
# 1. Créer un projet React Native CLI vierge (même nom que app.json : "AppGestionStock")
npx @react-native-community/cli init AppGestionStock --pm npm

# 2. Copier le contenu de ce livrable DANS ce nouveau projet
#    (écraser App.tsx, package.json, tsconfig.json, babel.config.js ;
#     ajouter le dossier src/)
cp -r ./AppGestionStock/* /chemin/vers/AppGestionStock/

cd /chemin/vers/AppGestionStock

# 3. Installer les dépendances
npm install

# iOS uniquement
cd ios && pod install && cd ..

# 4. Configurer l'environnement
cp .env.example .env
# éditer .env : API_BASE_URL doit pointer vers votre backend

# 5. Lancer
npm run android
# ou
npm run ios
```

### Liaison des icônes (react-native-vector-icons)

Suivez la [doc officielle](https://github.com/oblador/react-native-vector-icons#installation)
pour Android (`android/app/build.gradle`) et iOS (`Info.plist` + fonts
dans Xcode) — nécessaire pour que les icônes Material s'affichent.

## 5. Déployer pour une société spécifique (mode "build dédié")

Par défaut, l'app demande l'URL du serveur et le nom de la société au
premier lancement (`SetupScreen`). Pour livrer un **build figé** à un
client (sans cet écran) :

1. Ouvrir `src/config/appConfig.ts` → passer `isFixedDeployment: true`.
2. Ouvrir `src/types/branding.ts` → renseigner `DEFAULT_BRANDING` avec les valeurs du client (nom, URL API, couleurs).
3. Recompiler l'app pour ce client (nom de package Android/iOS distinct recommandé si plusieurs sociétés doivent installer l'app côte à côte sur le même device).

## 6. Sécurité — ce qui est déjà en place

- Token stocké dans le **Keychain (iOS) / Keystore (Android)**, jamais dans AsyncStorage (non chiffré).
- Déconnexion automatique locale sur réponse `401` du serveur (token expiré/révoqué).
- Contrôle d'accès par rôle et par privilège sur chaque action sensible (ajout/édition/suppression), à la fois dans l'UI (`PermissionGate`) et — c'est essentiel — **déjà appliqué côté backend** (permissions DRF `IsAdminUser` sur les routes vendeurs).
- Aucune donnée sensible commitée : `.env` est dans `.gitignore` par défaut d'un projet RN CLI, seul `.env.example` est versionné.

### À ajouter selon vos besoins (non inclus, car dépend du contexte de déploiement)

- **Certificate pinning** si l'app doit résister à des attaques MITM avancées (`react-native-ssl-pinning`).
- **Verrouillage par code PIN/biométrie** à l'ouverture de l'app (au-delà du token) — la structure (`appConfig.autoLockAfterMinutes`) est prête à accueillir ce comportement.
- **Obfuscation/ProGuard** renforcée pour la release Android.
- Politique de mots de passe côté backend si non déjà en place.

## 7. Structure du projet

```
src/
  api/            → client axios + endpoints + services (1 fichier par module métier)
  components/     → composants réutilisables (AppHeader, EmptyState, PermissionGate...)
  config/         → configuration centrale (appConfig.ts)
  hooks/          → usePermissions (RBAC)
  navigation/     → Root/Auth/Main navigators + 1 stack par module
  screens/        → 1 dossier par module métier
  store/          → Zustand : authStore (session), brandingStore (white-label)
  theme/          → thème Material (react-native-paper) piloté par le branding
  types/          → types alignés sur les modèles Django + navigation
  utils/          → secureStorage (Keychain), orderNumber (génération locale)
```

## 8. Prochaines étapes suggérées

Le module **Produits** est le plus abouti (recherche, filtres visuels,
upload photo) — bon modèle à répliquer si vous souhaitez enrichir un
autre module (ex. ajouter la recherche/filtre sur Commandes clients).

Pistes d'amélioration métier :
- Tableau de bord : remplacer les agrégations calculées côté client (`DashboardScreen`) par un futur endpoint `/api/dashboard/` côté backend, plus performant.
- Mode hors-ligne (file d'attente de synchronisation) si les vendeurs travaillent sans connexion en boutique.
