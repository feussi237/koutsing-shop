# Koutsing Shop

E-commerce de pièces automobiles — React 19 + Tailwind v4 (frontend, racine) · Laravel 12 (API, `backend/`) · MySQL.
UI en français (par défaut) et anglais.

## Démarrage local

### 1. Base de données MySQL
```sql
CREATE DATABASE koutsing_shop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'koutsing'@'localhost' IDENTIFIED BY 'un-mot-de-passe-fort';
GRANT ALL ON koutsing_shop.* TO 'koutsing'@'localhost';
```
(`backend/database/schema.sql` est un export de référence ; les migrations restent la source de vérité.)

### 2. API Laravel
```bash
cd backend
composer install
cp .env.example .env          # puis renseigner DB_*, ADMIN_EMAIL, ADMIN_PASSWORD
php artisan key:generate
php artisan migrate --seed    # réglages + administrateur (+ catalogue de démo hors production)
php artisan storage:link      # images produits
php artisan serve             # http://127.0.0.1:8000
php artisan test              # 42 tests (base `koutsing_shop_test`, cf. phpunit.xml)
```
- `ADMIN_PASSWORD` : 12 caractères minimum. **Entre guillemets** s'il contient `#` (`ADMIN_PASSWORD="Abc#1234567x"`), sinon `.env` le tronque.
- L'administrateur n'est créé que si `ADMIN_EMAIL` et `ADMIN_PASSWORD` sont définis. Aucun secret n'est versionné.

### 3. Frontend
```bash
npm install
npm run dev                   # http://localhost:5173 — /api et /storage sont proxifiés vers :8000
```
`BACKEND_URL=http://…` change la cible du proxy. En production : `VITE_API_URL=https://api.votre-domaine.com/api` avant `npm run build`.

## Configuration importante (`backend/.env`)
| Variable | Rôle |
|---|---|
| `FRONTEND_URL` | origine autorisée par CORS, lien de réinitialisation de mot de passe |
| `PAYMENT_DRIVER` | `sandbox` (développement uniquement, un numéro finissant par `0000` simule un échec) ou `manual` (l'admin confirme les paiements) |
| `LOG_CHANNEL=json` | logs structurés (une ligne JSON par événement : `order.placed`, `order.transition`, `auth.login_failed`…) |
| `MAIL_*` | e-mails de réinitialisation de mot de passe |

Production : `APP_ENV=production`, `APP_DEBUG=false`, `PAYMENT_DRIVER=manual`, HTTPS, `php artisan config:cache route:cache`.
Les données de carte bancaire ne sont jamais collectées ni stockées : paiement par mobile money, à la livraison ou virement.

## Hébergement (Hostinger VPS)
Nginx servant `dist/` pour le frontend et PHP-FPM pour `backend/public` (sous `api.`), MySQL local, `storage:link`, `chown www-data` sur `storage` et `bootstrap/cache`, un cron `* * * * * php artisan schedule:run` si des tâches planifiées sont ajoutées.

## Cas d'utilisation → fonctionnalités
- **Visiteur** : catalogue, recherche, filtres (catégorie, marque, véhicule, OEM, prix, stock, promotions), fiche produit, test de compatibilité, panier invité, demande de pièce, WhatsApp, FR/EN.
- **Client** : inscription / connexion / déconnexion / mot de passe oublié, profil, adresses, panier (fusionné à la connexion), commande + paiement, historique et suivi, notifications, avis vérifiés, demandes de pièces.
- **Administrateur** (`/admin`) : tableau de bord, produits (CRUD, images, compatibilité véhicules, stock), catégories / marques / fournisseurs, alertes de stock faible, clients, commandes et livraisons (machine à états), demandes de pièces, rapports (CSV), réglages du site, langues, notifications diffusées.

## Machine à états des commandes
`pending → confirmed → processing → shipped → delivered`; annulation possible jusqu'à `processing` (remise en stock une seule fois, remboursement si payée).
