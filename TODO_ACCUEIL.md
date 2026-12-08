# TODO — Refonte Page d'Accueil & Navigation (MboaAuto.cm)

Ce document suit l'ensemble des 11 modifications demandées pour l'accueil et les pages associées.

## Liste des tâches

- [x] **1. Header (Navigation principale)** : Ajouter les menus :
  - Pièces détachées (`/pieces-detachees`)
  - Garages (`/garages`)
  - Mon Park (`/compte?tab=park`)
  - Déposer une annonce (`/vendre`)
  *(Accessibles sur desktop et dans le menu mobile)*

- [x] **2. Bannière Hero défilante (Carrousel)** :
  - Transformer la bannière Hero en carrousel automatique et manuel (flèches / indicateurs).
  - Inclure des visuels d'automobiles ET des visuels de pièces détachées.

- [x] **3. Filtres de recherche rapide (`QuickSearchBox`) & « Plus de filtres » (`DetailedSearchPage`)** :
  - Placer les icônes de sélection de catégorie **en haut** (barre horizontale) et non sur le côté gauche.
  - Ajouter une icône dédiée **Pièces détachées** dans cette barre de catégories (avec ses champs de filtre adaptés et redirection vers `/pieces-detachees` ou `/recherche`).
  - Lorsqu'on sélectionne une catégorie (Voitures, Motos, 4x4/Pick-up, Utilitaires, Engins lourds, Pièces détachées) puis qu'on clique sur **« Plus de filtres »**, afficher les filtres spécifiques à **cette** catégorie sur `/recherche-detaillee` (et non toujours ceux de voiture).

- [x] **4. Catégories sélectionnées** :
  - Ajouter une carte **Pièces détachées** dans la section « Catégories sélectionnées » pointant vers `/pieces-detachees`.

- [x] **5. Retirer « Types de véhicules »** :
  - Supprimer la section « Types de véhicules » de la page d'accueil.

- [x] **6. Titre « Annonces à la une: Auto »** :
  - Remplacer « Annonces à la une au Cameroun » par **« Annonces à la une : Auto »**.

- [x] **7. Section « Annonces à la une : Pièces détachées »** :
  - Ajouter une nouvelle section carrousel affichant les pièces détachées à la une (`GET /spare-parts?featured=1`).

- [x] **8. Section « Garages populaires »** :
  - Ajouter une section présentant les garages populaires (`GET /garages`) avec lien vers `/garages`.

- [x] **9. Bloc « Vous avez un garage ? Faites-vous enregistrer chez nous »** :
  - Ajouter un bloc dédié aux professionnels de la réparation avec les 3 étapes :
    1. Création de compte
    2. Enregistrer son garage
    3. Création de devis
  - Avec bouton d'action vers l'inscription / espace garage (`/compte?tab=profile` ou `/connexion`).

- [x] **10. Marques populaires & Page « Toutes les marques (A à Z) »** :
  - Garder la section **« Marques populaires »** sur l'accueil.
  - Retirer **« Autres marques populaires »** de l'accueil.
  - Ajouter une flèche / lien sur « Marques populaires » redirigeant vers une nouvelle page `/marques` listant **toutes les marques classées de A à Z**.
  - Lorsqu'on clique sur une marque (depuis l'accueil ou `/marques`), afficher **toutes les offres (Auto ET Pièces détachées)** appartenant à cette marque (via une page/vue marque `/marques/:slug` ou `/recherche?brand_id=...` combinant véhicules + pièces détachées).

- [x] **11. Retirer le bloc « Marques de voitures populaires et plus sur notre marché automobile »** :
  - Supprimer cette section de la page d'accueil.
