# TODO — Nouvelles fonctionnalités & alignement Mobile MboaAuto

Alignement de l'application mobile (`mobile/`) avec les nouveautés Backend & Web du commit `1e3edd2`.

---

## 1. Location & Vente de véhicules (`listing_type` & `rent_period`)
- [x] **Types & Services** : Ajouter `listing_type?: 'sale' | 'rent'` et `rent_period?: 'day' | 'week' | 'month' | null` dans `src/types/index.ts`, `src/types/sellFlow.ts`, `src/lib/searchFilters.ts` et `src/services/vehicleService.ts`.
- [x] **Formatage prix** : Mettre à jour `formatPriceFcfa` / helper de prix dans `src/lib/format.ts` pour afficher `/ jour`, `/ semaine`, `/ mois` sur les annonces en location.
- [x] **Cartes & Détail véhicule** : Afficher le badge **À louer** / **À vendre** sur `VehicleCard.tsx` et `VehicleDetailScreen.tsx`.
- [x] **Recherche & Filtres** : Ajouter le filtre `listing_type` (Tous / À vendre / À louer) dans `HomeScreen.tsx`, `DetailedSearchScreen.tsx`, `MoreFiltersModal.tsx` et `SearchResultsScreen.tsx`.
- [x] **Publication d'annonce (`SellVehicleScreen.tsx`)** : Ajouter le choix **À vendre** / **À louer** + sélecteur `rent_period` et adapter le prix minimum (`1 000 FCFA` en location vs `100 000 FCFA` en vente).

---

## 2. Engins lourds, Années dès 1900, Visite technique & Recherche modèles
- [x] **Types & Meta** : Ajouter `heavy_machinery_body_types` dans `MetaProvider.tsx` et `src/types/index.ts` + support `fuel_type: 'autre'` et `transmission: 'semi_automatique'`.
- [x] **Accueil & Recherche** : Ajouter la catégorie **Engins lourds** dans `HomeScreen.tsx` et les filtres de `DetailedSearchScreen.tsx` / `MoreFiltersModal.tsx`.
- [x] **Formulaire dynamique (`SellVehicleScreen.tsx` / `SellStepForms.tsx`)** : Adapter le formulaire selon le type choisi (**Voiture**, **Moto**, **Engin lourd**).
- [x] **Années jusqu'à 1900** : Étendre le sélecteur d'année de l'année en cours jusqu'à **1900** dans la recherche et la création d'annonce.
- [x] **Visite technique (1 à 12)** : Remplacer le champ libre du mois de visite technique par un sélecteur de **1 à 12** (Janvier à Décembre) dans `SellVehicleScreen.tsx`.
- [x] **Autocomplete / Recherche modèles** : S'assurer que `MakeModelModal.tsx` charge tous les modèles de la marque sélectionnée avec recherche/filtrage instantané.

---

## 3. Espace « Pièces détachées »
- [x] **Types & Service** : Créer `src/services/sparePartService.ts` et ajouter les types `SparePart`, `SparePartMeta` dans `src/types/index.ts` (`GET /v1/spare-parts`, `GET /v1/spare-parts/meta`, `GET /v1/spare-parts/{id}`, `POST /v1/spare-parts`, `DELETE /v1/spare-parts/{id}`).
- [x] **Navigation** : Ajouter les routes `SparePartsHome`, `SparePartDetail`, `SparePartSell` dans `AppNavigator.tsx` et `navigation/types.ts`, et rendre l'espace accessible depuis `HomeScreen.tsx` / le menu.
- [x] **Accueil / Catalogue Pièces (`SparePartsHomeScreen.tsx`)** : Zone de recherche dédiée, filtres par catégorie/type de pièce, pièces à la une, fabricants avec compteurs.
- [x] **Fiche Pièce (`SparePartDetailScreen.tsx`)** : Photos, prix, état, compatibilité véhicule, coordonnées vendeur et partage.
- [x] **Publication Pièce (`SparePartSellScreen.tsx`)** : Formulaire de création d'annonce de pièce détachée avec upload photos.

---

## 4. Partage d'annonce sur les réseaux sociaux
- [x] **Fiche véhicule (`VehicleDetailScreen.tsx`)** : Ajouter un bouton de partage utilisant `Share.share(...)` natif (React Native) + raccourci WhatsApp et copie du lien de l'annonce.
- [x] **Fiche pièce (`SparePartDetailScreen.tsx`)** : Ajouter le même partage sur les fiches pièces détachées.

---

## 5. QR Code Parc Auto & Historique public
- [x] **Service (`userSpaceService.ts`)** : Ajouter `fetchPublicParkHistory(vehicleCode)` (`GET /v1/park/public/{vehicleCode}`).
- [x] **Génération & Affichage QR Code (`ParkVehicleDetailScreen.tsx`)** : Afficher le QR Code unique du véhicule du parc (via `vehicle_code` / URL publique `/parc-auto/{vehicleCode}`) avec option de partage/téléchargement.
- [x] **Vue Historique scannable (`ParkVehiclePublicScreen.tsx`)** : Créer l'écran affichant les infos du véhicule, le propriétaire, les devis validés, travaux effectués, pièces remplacées et constats (accessible via le bouton « Voir l'historique public » ou deep link).

---

## 6. Devis UX : Code client / Code auto, Aperçu & Compteurs
- [x] **Service (`userSpaceService.ts`)** : Ajouter `searchParkClients(q)` (`GET /v1/park/clients`) et `fetchClientParkVehicles(clientCode, q)` (`GET /v1/park/client-vehicles`).
- [x] **Code client & Code auto sur 2 lignes (`QuotesScreen.tsx`)** : Disposer **Code client** et **Code auto** sur 2 lignes distinctes avec un bouton de recherche ouvrant une modale de sélection des clients ou des véhicules habituels du client pour pré-remplir directement.
- [x] **Aperçu avant impression / partage WhatsApp (`QuotesScreen.tsx`)** : Ajouter une modale **Aperçu** fidèle du devis / facture avant d'exporter ou partager sur WhatsApp.
- [x] **Compteurs chiffrés (`QuotesScreen.tsx`)** : Afficher le nombre de **devis créés** et de **devis reçus**.

---

## 7. Compteur rouge Notifications & Messages non lus
- [x] **Service (`userSpaceService.ts`)** : Mettre à jour `fetchMyInquiries()` pour récupérer `unread_count` et ajouter `markInquiryRead(id)` (`POST /v1/my-inquiries/{inquiry}/read`).
- [x] **Messages (`InquiriesScreen.tsx` & `AccountScreen.tsx`)** : Afficher le badge compteur rouge des messages non lus sur l'entrée **Messages** dans `AccountScreen` (et/ou onglet) et décrémenter le compteur au clic sur un message dans `InquiriesScreen`.
- [x] **Notifications (`NotificationsProvider.tsx` & `NotificationsScreen.tsx`)** : Vérifier la synchronisation du compteur rouge sur la cloche avec les nouvelles alertes intelligentes (recherches enregistrées >= 50%) et décrémentation au clic.

---

## 8. Traductions & Tests
- [x] **i18n (`src/i18n/translations.ts`)** : Ajouter toutes les clés FR / EN pour les nouvelles fonctionnalités.
- [x] **Vérification** : Lancer `npx tsc --noEmit` et les tests Jest (`npm test`) après chaque lot.

---

## 9. Synchronisation Web → Mobile : Marques, Modèles & Articles (`modif.pdf` + demande utilisateur)
- [x] **Marques & Modèles complets (`MetaProvider.tsx`, `MakeModelModal.tsx`, Backend/Seeders)** : S'assurer que toutes les marques et modèles du web (voiture, moto, utilitaire, engins lourds : Caterpillar, chariot, tracteur, etc.) sont bien présents et remontés sans filtrage/troncature sur mobile.
- [x] **Articles / Conseils complets (`AdviceScreen.tsx` / `/advice`)** : S'assurer que tous les articles présents sur le web sont affichés et synchronisés sur mobile.

---

## 10. Retours `modif.pdf` — Accueil & Navigation (onglets)
- [x] **Liste infinie sur l'accueil (`HomeScreen.tsx`)** : Réactiver et paginer en liste infinie les véhicules (à vendre / à louer) après la section « Types de véhicules » (et/ou onglet dédié).
- [x] **Refonte des onglets du bas (`AppNavigator.tsx` & `AccountScreen.tsx`)** :
  - [x] Renommer **Accueil** en **Auto** (dédié aux véhicules).
  - [x] Remplacer l'onglet **Favoris** par **Pièces** (dédié aux pièces détachées, avec recherche/catalogue comme la page Auto) et déplacer **Favoris** dans **Mon Compte** (`AccountScreen.tsx`).
  - [x] Renommer l'onglet **Vendre** en **Vendre / Louer**.

---

## 11. Retours `modif.pdf` — Mon Parc, Travaux, Devis & Factures
- [x] **Mon Parc — Sélecteur Marque & Modèle (`ParkScreen.tsx`)** : Remplacer les champs texte libre Marque / Modèle lors de l'ajout d'un véhicule au parc par des sélecteurs depuis la liste des marques/modèles (`MakeModelModal` / `MetaProvider`).
- [x] **Devis — Saisie Quantité (`QuotesScreen.tsx`)** : Permettre de vider le champ quantité et saisir librement au clavier numérique sans forcer le retour immédiat à `1`.
- [x] **Devis validés → Travaux (`QuotesScreen.tsx` & `WorksScreen.tsx`)** : Ajouter un filtre/onglet « Validés » sur les devis et permettre de démarrer un travail directement à partir d'un devis validé (en plus de la création simple).
- [x] **Travaux — Sélecteur de statut & Dates (`WorksScreen.tsx`)** : Remplacer/clarifier le changement de statut par un `Select` explicite (**Planifié** / **En cours** / **Terminé**) et afficher/éditer les dates de début (`started_at`) et de fin (`completed_at`).
- [x] **Parc : Retirer « Conseils » & Ajouter « Factures » (`AccountScreen.tsx` + `InvoicesScreen.tsx`)** :
  - [x] Retirer **Conseils & Code de la route** de l'espace gestion Parc dans `AccountScreen.tsx`.
  - [x] Ajouter l'espace **Factures** permettant de créer une facture directement (moyens de paiement, lignes, client/véhicule, aperçu avant impression / partage WhatsApp).

---

## 12. Retours `modif.pdf` — Contact WhatsApp & Recherches enregistrées
- [x] **Contact WhatsApp (`VehicleDetailScreen.tsx` & `SparePartDetailScreen.tsx`)** : Vérifier et corriger le formatage du numéro WhatsApp (ajout indicatif `237` si numéro camerounais local, gestion erreur si absent).
- [x] **Recherches enregistrées (`DetailedSearchScreen.tsx` / `AccountScreen.tsx`)** : Vérifier l'enregistrement d'une recherche sur mobile et l'affichage des alertes automatiques lors d'un match >= 50%.

---

## 13. Filtres Vente/Location, Seeding complet & Audit métier mobile
- [x] **Filtres Tout / À vendre / À louer** : Corriger le filtre `listing_type` dans la recherche et les résultats par catégorie (Voiture, Moto, Engins lourds, etc.) pour que « À vendre » et « À louer » affichent bien les annonces correspondantes.
- [x] **Seeding Voitures à louer** : Ajouter ~24 voitures à louer (`listing_type: 'rent'`, `rent_period`) et assurer une bonne répartition vente/location sur les autres catégories.
- [x] **Seeding Engins lourds & Images uniques** : Seeder des engins lourds (camions, Caterpillar, pelles, bulldozers, etc.) dans la catégorie `heavy_machinery` et remplacer les images dupliquées par des images variées et uniques.
- [x] **Seeding Pièces détachées** : Seeder des pièces détachées (moteurs, pièces voiture, pièces moto, pièces engins lourds) avec ~5 images distinctes par catégorie.
- [x] **Audit complet de la logique métier mobile** : Parcourir tous les écrans, services, formulaires et flux (Auto, Pièces, Vendre/Louer, Recherche, Favoris, Parc, Devis, Travaux, Factures, Messages, Alertes) et vérifier `tsc` + Jest.

---

## 14. Profil Vendeur & Page Détails Garage
- [x] **Profil Vendeur (`SellerProfileScreen.tsx` & `GET /v1/sellers/{user}`)** : Rendre la carte Vendeur cliquable sur `VehicleDetailScreen.tsx` et `SparePartDetailScreen.tsx` pour afficher le profil du vendeur (infos, contact WhatsApp/Téléphone) et toutes ses annonces actives (véhicules & pièces détachées).
- [x] **Détails Garage (`GarageDetailScreen.tsx` & `GET /v1/garages/{user}`)** : Rendre chaque garage cliquable dans `GaragesScreen.tsx` pour ouvrir sa page détails (infos complètes, services offerts, localisation + Google Maps, contact & annonces du garage).

---

## 15. Retours Jordan — Navigation, Pubs, Recherche globale, Devis PDF/Voice IA & QR Code
- [x] **Réorganisation des 5 menus (`AppNavigator.tsx`, `translations.ts`)** : Ordre **Auto** → **Pièces** → **Recherche** → **Louer/Vendre** → **Mon Parc**.
- [x] **Menu Auto (`HomeScreen.tsx`) & Menu Pièces (`SparePartsHomeScreen.tsx`)** :
  - [x] Retirer la carte raccourci « Pièces détachées » et toutes les pièces détachées du fil d'actualité dans `HomeScreen.tsx`.
  - [x] Remplacer la bannière fixe `MboaAuto.` dans `HomeScreen.tsx` par un carrousel publicitaire défilant automatiquement, et l'ajouter aussi en haut de `SparePartsHomeScreen.tsx`.
- [x] **Menu Recherche globale (`DetailedSearchScreen.tsx`, `SearchResultsScreen.tsx`)** : Permettre de tout rechercher (Autos et Pièces détachées) depuis le 3e onglet.
- [x] **Menu Louer/Vendre (`SellChoiceScreen.tsx`, `SellVehicleScreen.tsx`, `SparePartSellScreen.tsx`)** : Écran de choix **Auto / Pièce** et **Vendre / Louer** avant d'ouvrir le formulaire adapté.
- [x] **Devis PDF, Prix unitaire & Total en gras (`QuotesScreen.tsx`)** :
  - [x] Téléchargement / impression / partage d'un devis au format **PDF**.
  - [x] Affichage systématique du **prix unitaire** à côté de la quantité (ex. `x2`) dans l'aperçu, le PDF et le partage texte.
  - [x] Montant **Total en gras**.
- [x] **Devis par note vocale IA (`QuotesScreen.tsx` + Backend Gemini)** : Enregistrement vocal du constat par le garagiste et génération automatique du devis écrit via `GEMINI_API_KEY`.
- [x] **QR Code Parc Auto (`ParkScreen.tsx`, `ParkVehicleDetailScreen.tsx`)** : Lecteur/scanner QR intégré + deep linking `/parc-auto/:vehicleCode` ouvrant `ParkVehiclePublicScreen`, et bouton **Imprimer** (fiche QR imprimable/PDF comme sur le Web).

---

## 16. Alignement Garages (Backend `garages` & Web `d3aeb48`)
- [x] **Types & Service Garages (`src/types/index.ts`, `src/services/userSpaceService.ts`)** :
  - [x] Mettre à jour `GaragePartner` avec les nouveaux champs du modèle `Garage` (`vehicle_types`, `opening_hours`, `latitude`, `longitude`, `owner`, `photo_path`, `specialties`, `address`, `description`).
  - [x] Ajouter les appels API : `getMyGarages()` (`GET /v1/my-garages`), `createGarage()` (`POST /v1/garages`), `updateGarage(id)` (`POST/PUT /v1/garages/{id}`), `deleteGarage(id)` (`DELETE /v1/garages/{id}`), et `requestGarageQuote(garageId, payload)` (`POST /v1/garages/{id}/quote-request`).
  - [x] Ajouter le filtre `vehicle_type` (Auto / Moto / Engin lourd) et `specialty` dans `getGarages()`.
- [x] **Annuaire & Détails Garages (`GaragesScreen.tsx`, `GarageDetailScreen.tsx`)** :
  - [x] Ajouter les filtres par **spécialité** et **type de véhicule** dans `GaragesScreen.tsx`.
  - [x] Afficher `opening_hours`, `vehicle_types` et les coordonnées GPS (`latitude`/`longitude`) sur `GaragesScreen.tsx` et `GarageDetailScreen.tsx`, avec itinéraire Google Maps précis via coordonnées GPS si disponibles.
  - [x] Ajouter le bouton et la modale **Demander un devis** (`POST /v1/garages/{id}/quote-request`) depuis `GaragesScreen.tsx` et `GarageDetailScreen.tsx`.
- [x] **Gestion « Mes Garages » (`MyGaragesScreen.tsx`, `AccountScreen.tsx`, `AppNavigator.tsx`)** :
  - [x] Créer l'écran `MyGaragesScreen.tsx` (multi-garages par utilisateur : lister, créer, modifier, supprimer un garage avec photo, spécialités, types de véhicules, horaires et position GPS).
  - [x] Ajouter l'entrée **Mes garages** dans l'Espace Utilisateur (`AccountScreen.tsx`) et afficher les RDV reçus par ses garages dans `GaragesScreen.tsx` / `MyGaragesScreen.tsx`.

---

## 17. Alignement Pièces détachées & Recherche (`d3aeb48`)
- [x] **Filtres & Résultats Pièces (`SparePartsHomeScreen.tsx`, `SparePartsSearchResultsScreen` ou `SearchResultsScreen.tsx`)** :
  - [x] Placer les filtres de catégories en haut et retirer la grille « Toutes les pièces détachées » de l'accueil pièces (`SparePartsHomeScreen.tsx`), en redirigeant la recherche rapide vers une vue résultats dédiée aux pièces détachées.
  - [x] Adapter les filtres spécifiques aux pièces détachées dans `DetailedSearchScreen.tsx` lorsqu'on sélectionne la catégorie Pièces.

---

## 18. Alignement Accueil, Marques A-Z & Bannières contextuelles (`d3aeb48`)
- [x] **Marques A-Z & Offres par marque (`BrandsScreen.tsx`, `BrandOffersScreen.tsx`, `HomeScreen.tsx`)** :
  - [x] Ajouter la section **Marques populaires** sur l'accueil avec lien vers une page listant **toutes les marques (A à Z)**.
  - [x] Au clic sur une marque, afficher les offres combinées (**Auto + Pièces détachées**) de cette marque.
- [x] **Accueil — Sections Garages & Bannières (`HomeScreen.tsx`, `AdCarousel.tsx`)** :
  - [x] Ajouter la section **Garages populaires** sur l'accueil (`GET /v1/garages`) avec lien vers `GaragesScreen`.
  - [x] Ajouter le bloc **« Vous avez un garage ? Faites-vous enregistrer chez nous »** (3 étapes + accès vers `MyGaragesScreen` / `Login`).
  - [x] Adapter les bannières hero défilantes (`AdCarousel.tsx`) de façon contextuelle sur les écrans principaux (Auto, Pièces, Garages, Recherche).
