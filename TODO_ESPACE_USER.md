# Plan de Travail & TODO List — Refonte de l'Espace Utilisateur (`MboaAuto.cm`)

> **Objectif** : Transformer l'espace utilisateur (accessible depuis le bouton violet du Header `/compte`) en un tableau de bord complet de gestion automobile personnelle et professionnelle, tout en conservant le thème sombre (`#121316` / `#1C1D22` / `#FA3C00`) et l'existant (Favoris, Recherches, Mes annonces, Messages reçus, Mon profil).

---

## Architecture Cible de l'Espace Utilisateur (`/compte`)

Navigation latérale (desktop) / barre horizontale (mobile) dans `AccountPage` regroupant :
1. **Mon Parc** (véhicules personnels, codes, échéances, détail véhicule, constats, historique)
2. **Mes Devis** (devis créés, devis reçus à valider, devis autonomes PDF, en-tête entreprise)
3. **Travaux** (suivi des réparations par catégorie : Carrosserie, Pneus, Mécanique, etc.)
4. **Mes Dépenses** (suivi financier global et par véhicule en FCFA)
5. **Alertes & Notifications** (échéances 1 mois / 1 semaine / 1 jour + devis reçus/modifiés)
6. **Conseils & Code de la route** (guides d'entretien, sécurité et code de la route)
7. **Marketplace (existant)** : Favoris, Recherches sauvegardées, Mes annonces, Messages reçus, Mon profil

---

## Phase 1 — Base de Données & Modèles (Backend Laravel)

- [ ] **1.1 Code Client sur `users`**
  - Migration : ajouter `client_code` (string unique, ex. `CLI-8F2A91`, indexé) à la table `users`.
  - Générer automatiquement `client_code` à la création d'un utilisateur (`User` boot / /q`AuthController::register`) et backfill pour les utilisateurs existants.
- [ ] **1.2 Table `park_vehicles` (Mon Parc)**
  - Champs : `id`, `user_id` (FK), `vehicle_code` (unique, ex. `VEH-4K92B1`), `brand_name`, `model_name`, `brand_id` (nullable FK), `car_model_id` (nullable FK), `plate_number` (immatriculation), `year`, `mileage_km`, `fuel_type`, `transmission`, `color`, `vin` (optionnel), `photo_path` (nullable), `insurance_expires_at` (date), `technical_visit_expires_at` (date), `vignette_expires_at` (date), `next_oil_change_km` / `next_oil_change_date`, `notes`, `timestamps`.
- [ ] **1.3 Table `vehicle_constats` (Constats écrits & audio)**
  - Champs : `id`, `park_vehicle_id` (nullable FK), `author_id` (FK `users` — l'auteur du constat, ex. le mécanicien qui établit le devis), `type` (`written` | `audio` | `mixed`), `title`, `description` (text nullable), `audio_path` (string nullable), `audio_duration_sec` (nullable), `mileage_at_constat` (nullable), `constat_date`, `attachments_json` (photos optionnelles), `timestamps`.
- [ ] **1.4 Table `quote_headers` (En-tête personnalisée des devis)**
  - Champs : `id`, `user_id` (unique FK), `company_name`, `activity_label` (ex. Garage / Mécanique générale), `logo_path` (nullable), `phone`, `email`, `address`, `city`, `tax_id` (NIU / RC), `footer_note`, `timestamps`.
- [ ] **1.5 Tables `quotes` & `quote_items` (Devis & Factures)**
  - `quotes` : `id`, `quote_number` (unique, ex. `DEV-2026-0001`), `author_id` (FK `users`), `client_id` (nullable FK `users`), `park_vehicle_id` (nullable FK `park_vehicles`), `constat_id` (nullable FK `vehicle_constats`), `is_standalone` (boolean : devis libre sans client/véhicule indexé), `standalone_client_name`, `standalone_client_phone`, `standalone_vehicle_label`, `title`, `work_category` (enum/string : `mecanique`, `carrosserie`, `pneus`, `electricite`, `climatisation`, `vidange`, `freinage`, `suspension`, `autre`), `status` (`draft`, `pending_validation`, `validated`, `rejected`, `completed`), `total_fcfa`, `advance_paid_fcfa` (avance), `payment_status` (`unpaid`, `partial`, `paid`), `notes`, `validated_at`, `updated_count`, `timestamps`.
  - `quote_items` : `id`, `quote_id` (FK), `designation`, `item_type` (`part` pièce | `labor` main-d'œuvre), `work_category` (nullable), `quantity`, `unit_price_fcfa`, `total_price_fcfa`, `is_part_replaced` (boolean pour alimenter l'historique des pièces changées).
- [ ] **1.6 Table `work_orders` (Menu Travaux)**
  - Champs : `id`, `user_id` (FK propriétaire), `park_vehicle_id` (nullable FK), `quote_id` (nullable FK), `category` (`carrosserie`, `pneus`, `mecanique`, etc.), `title`, `description`, `progress_status` (`planned`, `in_progress`, `done`), `started_at`, `completed_at`, `timestamps`.
- [ ] **1.7 Table `expenses` (Menu Mes Dépenses)**
  - Champs : `id`, `user_id` (FK), `park_vehicle_id` (nullable FK), `quote_id` (nullable FK), `category` (`reparation`, `carburant`, `assurance`, `visite_technique`, `vignette`, `pieces`, `lavage`, `autre`), `title`, `amount_fcfa`, `expense_date`, `notes`, `timestamps`.
- [ ] **1.8 Table `user_notifications` (Alertes & Notifications)**
  - Champs : `id`, `user_id` (FK), `type` (`expiry_1_month`, `expiry_1_week`, `expiry_1_day`, `quote_received`, `quote_updated`, `quote_validated`), `title`, `body`, `data_json` (liens `park_vehicle_id`, `quote_id`, etc.), `read_at` (nullable), `unique_key` (pour éviter les doublons d'alerte d'échéance), `timestamps`.
- [ ] **1.9 Table `advice_articles` (ou données structurées Conseils & Code de la route)**
  - Catégories : `entretien`, `securite`, `code_route`, `papiers_vehicule`.

---

## Phase 2 — API REST & Logique Métier (Backend Laravel)

- [ ] **2.1 Mon Parc (`ParkVehicleController`)**
  - `GET /api/v1/park/vehicles` : lister les véhicules du parc de l'utilisateur connecté.
  - `POST /api/v1/park/vehicles` : ajouter un véhicule (génération automatique du `vehicle_code`, upload photo).
  - `GET /api/v1/park/vehicles/{parkVehicle}` : détail complet d'un véhicule (infos, devis validés / factures avec avance, historique des pièces changées, constats, dépenses liées).
  - `PUT /api/v1/park/vehicles/{parkVehicle}` & `DELETE /api/v1/park/vehicles/{parkVehicle}` : modifier (kilométrage, échéances assurance/visite) ou supprimer.
  - `GET /api/v1/park/lookup?client_code=...&vehicle_code=...` : vérifier et pré-afficher le nom du client et le véhicule ciblé lors de la création d'un devis (sans exposer de données sensibles).
- [ ] **2.2 Constats (`ConstatController`)**
  - `GET /api/v1/park/vehicles/{parkVehicle}/constats` : lister les constats liés au véhicule (y compris ceux créés par les mécaniciens sur ses devis).
  - `POST /api/v1/constats` : créer un constat écrit et/ou audio (upload fichier audio `.webm`, `.mp3`, `.wav`, `.m4a`, max 10 Mo, stockage `storage/app/public/constats`), rattaché à l'auteur et optionnellement à un `park_vehicle_id`.
  - `DELETE /api/v1/constats/{constat}` : supprimer un constat (par son auteur).
- [ ] **2.3 En-tête de Devis (`QuoteHeaderController`)**
  - `GET /api/v1/quote-header` : récupérer l'en-tête configurée de l'utilisateur.
  - `POST /api/v1/quote-header` (multipart/form-data) : enregistrer/mettre à jour nom d'entreprise, logo, adresse, téléphone, NIU, pied de page.
- [ ] **2.4 Devis & Workflow de Validation (`QuoteController`)**
  - `GET /api/v1/quotes?scope=created|received` : lister les devis créés par l'utilisateur et les devis reçus sur ses véhicules.
  - `POST /api/v1/quotes` : créer un devis (lié via `client_code` + `vehicle_code`, OU mode autonome `is_standalone=true` sans client/véhicule indexé). Permet de **créer et joindre directement un constat écrit ou audio** (ou d'attacher un `constat_id` existant). Calcul automatique des totaux. Envoi d'une notification `quote_received` au propriétaire si lié.
  - `GET /api/v1/quotes/{quote}` : afficher un devis (avec en-tête de l'auteur + lignes + constat lié).
  - `PUT /api/v1/quotes/{quote}` : modifier un devis (auteur uniquement). Met à jour les lignes/totaux, incrémente `updated_count` et envoie automatiquement une **notification `quote_updated` au destinataire**.
  - `POST /api/v1/quotes/{quote}/validate` : validation par le propriétaire du véhicule :
    - Choix/confirmation de la catégorie de travail (`work_category` : Carrosserie, Pneus, Mécanique, etc.).
    - Saisie optionnelle d'une **avance (`advance_paid_fcfa`)**.
    - Création automatique d'une entrée dans **Travaux (`work_orders`)** dans la catégorie choisie.
    - Création/mise à jour automatique d'une **Dépense (`expenses`)** si une avance/paiement est saisi.
    - Notification `quote_validated` envoyée à l'auteur du devis.
  - `POST /api/v1/quotes/{quote}/payment` : enregistrer un complément d'avance / solder une facture.
  - `GET /api/v1/quotes/{quote}/pdf` (ou génération PDF côté frontend/backend) : export PDF propre avec en-tête personnalisée (logo, entreprise), tableau des pièces/prestations, total et avance.
- [ ] **2.5 Travaux (`WorkOrderController`)**
  - `GET /api/v1/works` : lister les travaux regroupés/filtrables par catégorie (`carrosserie`, `pneus`, `mecanique`, etc.) et par véhicule.
  - `POST /api/v1/works` & `PUT /api/v1/works/{workOrder}` : créer manuellement un travail ou mettre à jour son statut (`planned`, `in_progress`, `done`) / sa catégorie.
- [ ] **2.6 Mes Dépenses (`ExpenseController`)**
  - `GET /api/v1/expenses` : lister les dépenses avec filtres (`park_vehicle_id`, `category`, `month`/`year`) + résumé statistique (total mensuel, total par véhicule, total par catégorie).
  - `POST /api/v1/expenses` & `DELETE /api/v1/expenses/{expense}` : ajouter une dépense manuelle ou supprimer.
- [ ] **2.7 Alertes & Notifications (`NotificationController` + Scheduler)**
  - Commande Artisan `app:check-vehicle-alerts` (planifiée quotidiennement + exécutable à la demande) :
    - Vérifie `insurance_expires_at`, `technical_visit_expires_at`, `vignette_expires_at` pour tous les véhicules du parc.
    - Génère une alerte **1 mois avant** (`30 jours`), **1 semaine avant** (`7 jours`) et **1 jour avant** (`1 jour`) sans doublon (`unique_key`).
  - `GET /api/v1/notifications` : lister les notifications + compteur `unread_count`.
  - `POST /api/v1/notifications/{notification}/read` & `POST /api/v1/notifications/read-all` : marquer comme lu.
- [ ] **2.8 Conseils & Code de la route (`AdviceController`)**
  - `GET /api/v1/advice` : retourner les fiches conseils et règles du code de la route filtrables par catégorie et mot-clé.
- [ ] **2.9 Tests Automatisés (`MboaAutoApiTest` / nouveaux tests Feature)**
  - Tester : génération `client_code` & `vehicle_code`, création de constat écrit/audio, création devis lié + devis autonome, validation devis -> création travail + dépense, mise à jour devis -> notification destinataire, alertes 30j/7j/1j.

---

## Phase 3 — Interface Utilisateur (Frontend React + TypeScript + Tailwind)

- [ ] **3.1 Restructuration du Shell `AccountPage.tsx` (Espace Utilisateur)**
  - Mise en place d'une **barre latérale (sidebar) structurée** à gauche (et menu compact sur mobile) avec badges de compteur (devis à valider, notifications non lues).
  - Affichage permanent du **Code Client (`CLI-XXXXXX`)** avec bouton "Copier le code" en haut de l'espace utilisateur.
  - Mise à jour du `Header.tsx` : clic sur la cloche → `/compte?tab=notifications` avec badge réel des alertes non lues.
- [ ] **3.2 Module « Mon Parc » (`ParkSection` + `ParkVehicleDetail`)**
  - Liste des véhicules du parc en cartes (photo, marque/modèle, immatriculation, badge `vehicle_code` copiable, indicateurs d'échéance assurance/visite).
  - Modal / formulaire d'ajout et d'édition d'un véhicule du parc.
  - **Vue Détail du Véhicule** :
    - Onglet **Devis & Factures validés** (montant total, avance payée, reste à payer, bouton ajouter paiement, téléchargement PDF).
    - Onglet **Historique des pièces changées** (chronologie des pièces issues des devis validés + kilométrage).
    - Onglet **Constats (Écrits & Audio)** : consultation des constats réalisés sur le véhicule (avec auteur, date, texte et lecteur audio intégré).
- [ ] **3.3 Module « Mes Devis » (`QuotesSection`)**
  - Sous-onglets : **Devis reçus (à valider / validés)**, **Devis que j'ai créés**, **En-tête de mes devis**.
  - **Formulaire Nouveau Devis / Modifier Devis** :
    - Switch entre **Devis client + véhicule du parc** (saisie `client_code` + `vehicle_code` avec prévisualisation immédiate du véhicule) et **Devis libre (sans indexation)**.
    - **Bloc Constat intégré au devis** : celui qui crée le devis peut rédiger un constat écrit et/ou **enregistrer un constat audio (`MediaRecorder`)** / importer un fichier audio directement dans le formulaire pour l'ajouter au devis (et au dossier du véhicule).
    - Éditeur dynamique de lignes (désignation, type pièce/main-d'œuvre, catégorie travail, quantité, prix unitaire, case "pièce changée", calcul auto du total).
  - **Modal de Validation de Devis** (côté propriétaire) :
    - Choix/confirmation de la catégorie de travail (Carrosserie, Pneus, Mécanique, etc.) pour l'envoi vers le menu **Travaux**.
    - Saisie de l'avance éventuelle.
  - **Génération & Partage PDF** :
    - Aperçu imprimable / téléchargement PDF propre avec l'en-tête personnalisée (logo, entreprise, coordonnées) + bouton partage rapide **WhatsApp**.
  - **Configuration En-tête** : formulaire pour importer un logo, renseigner nom d'entreprise, NIU, adresse, téléphone, pied de page.
- [ ] **3.4 Module « Travaux » (`WorksSection`)**
  - Vue par catégories (Carrosserie, Pneus, Mécanique, Électricité, Climatisation, Vidange, Freinage, etc.) avec filtres par véhicule.
  - Changement rapide du statut d'avancement (`Planifié` → `En cours` → `Terminé`) et accès direct au devis associé.
- [ ] **3.5 Module « Mes Dépenses » (`ExpensesSection`)**
  - Cartes KPI (Total dépenses du mois, Total global, Véhicule le plus coûteux).
  - Formulaire d'ajout de dépense manuelle (carburant, assurance, péage, visite technique, etc.).
  - Tableau filtrable par véhicule, catégorie et période.
- [ ] **3.6 Module « Alertes & Notifications » (`NotificationsSection`)**
  - Flux chronologique avec icônes distinctes : alertes d'échéance (rouge 1j, orange 1 sem, jaune 1 mois) et notifications devis (nouveau devis, devis modifié, devis validé).
  - Actions : marquer comme lu, ouvrir directement le devis ou le véhicule concerné.
- [ ] **3.7 Module « Conseils & Code de la route » (`AdviceSection`)**
  - Barre de recherche + filtres par thème (Code de la route, Entretien courant, Contrôle technique, Sécurité routière).
  - Fiches claires et lisibles adaptées au contexte camerounais.

---

## Phase 4 — Vérification Finale & Recette

- [ ] **4.1 Tests Backend** : `php artisan test` (tous les endpoints parc, constats, devis, travaux, dépenses, notifications).
- [ ] **4.2 Qualité Frontend** : `npm run lint` (0 erreur) et `npm run build` (`tsc -b && vite build`).
- [ ] **4.3 Test bout-en-bout (E2E manuel)** :
  - User A ajoute un véhicule dans *Mon Parc*, note son `client_code` et `vehicle_code`.
  - User B (mécanicien) crée un devis pour ce véhicule en y **ajoutant un constat audio/écrit**, puis crée un devis autonome en PDF.
  - User A reçoit la notification, valide le devis dans *Carrosserie* avec une avance → vérifie l'apparition dans *Travaux*, *Mes Dépenses*, et *Détail véhicule* (facture + pièces changées).
  - User B modifie le devis → User A reçoit la notification de modification.
