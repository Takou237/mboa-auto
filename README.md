# MboaAuto.cm

Place de marché automobile inspirée de `mobile.de/fr`, adaptée au contexte camerounais (prix en FCFA, villes du Cameroun, contact WhatsApp direct, interface bilingue FR/EN).

## Stack Technique
- **Frontend** : React + TypeScript + Vite + Tailwind CSS (`frontend/`)
- **Backend** : Laravel + Sanctum + MySQL (`backend/`)

## Démarrage rapide

### Backend (Laravel)
```powershell
cd backend
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

### Frontend (React)
```powershell
cd frontend
npm install
npm run dev
```
