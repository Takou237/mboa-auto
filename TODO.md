# TODO — Nouvelles fonctionnalités & améliorations MboaAuto

## 1. Location & Vente de véhicules
- [x] Ajouter une étape dans le flux de création d'annonce demandant si le véhicule est **à vendre** ou **à louer** (ex. `listing_type`: `sale` | `rent`).
- [x] Adapter les champs (prix FCFA vs tarif journalier/hebdo/mensuel) selon le choix.
- [x] Afficher clairement le badge **À louer** / **À vendre** sur les cartes et fiches véhicules, et ajouter le filtre dans la recherche.

## 2. Carrousel « Annonces à la une au Cameroun » (Accueil)
- [x] Permettre le défilement fluide à gauche et à droite (animation de défilement) sur toutes les annonces à la une, quel que soit leur nombre (ne plus limiter à 4).

## 3. Espace « Pièces détachées » (Remplacement de « Vendre » dans le header)
- [x] Retirer **Vendre** du header et ajouter le menu **Pièces détachées**.
- [x] Créer une page d'accueil dédiée aux pièces détachées (même structure que l'accueil véhicules) :
  - [x] Zone de recherche dédiée.
  - [x] Filtres adaptés aux types de pièces détachées (moteur, freinage, suspension, carrosserie, électricité, filtration, pneumatiques, etc.).
  - [x] Catégories de pièces détachées & catégories populaires.
  - [x] Types de pièces.
  - [x] Annonces de pièces à la une.
  - [x] Fabricants de pièces (avec le nombre de pièces disponibles par fabricant).
  - [x] Formulaire de création d'annonce pour la vente de pièces détachées.

## 4. QR Code par véhicule du parc (Historique & fiche publique)
- [x] Générer un QR Code unique pour chaque véhicule de « Mon Parc ».
- [x] Créer la page/vue scannable affichant les informations du véhicule et l'historique complet de toutes les interventions effectuées dessus (travaux, constats, entretiens).

## 5. Notifications intelligentes sur les recherches enregistrées (match >= 50%)
- [x] Lors de la publication d'une nouvelle annonce, comparer avec les recherches enregistrées des utilisateurs.
- [x] Envoyer une notification automatique dès qu'une annonce correspond à 100% ou à au moins **50%** des critères d'une recherche enregistrée.

## 6. Catégorie & filtres « Engins lourds » + formulaire dynamique par type
- [x] Ajouter la catégorie **Engins lourds** (pelles, bulldozers, chargeuses, grues, compacteurs, niveleuses, etc.) dans les types de véhicules, l'accueil et les filtres de recherche.
- [x] Adapter dynamiquement le formulaire de création d'annonce selon le type choisi (**Voiture**, **Moto**, **Engin lourd**, **Pièce détachée**).

## 7. Liste complète des modèles par marque + Autocomplete
- [x] Charger et afficher tous les modèles existants de la marque sélectionnée.
- [x] Utiliser un composant `select` avec recherche / autocomplétion.

## 8. Liste des années jusqu'à 1900
- [x] Étendre le sélecteur d'années (création d'annonce et filtres de recherche) de l'année en cours jusqu'à **1900**.

## 9. Visite technique (mois) en select de 1 à 12
- [x] Dans le formulaire de vente/création de véhicule, remplacer le champ libre du mois de visite technique par un `select` de **1 à 12** (Janvier à Décembre).

## 10. Partage d'annonce sur les réseaux sociaux
- [x] Ajouter des boutons de partage (WhatsApp, Facebook, X/Twitter, copie du lien, Web Share API) sur les fiches annonces.

## 12. Compteur rouge de notifications (Cloche & Messages profil)
- [x] Afficher un badge compteur rouge sur la cloche des alertes/notifications dès qu'il y a un nouveau message/alerte non lu.
- [x] Décrémenter le compteur au clic sur chaque notification/message (idem pour l'onglet **Messages** dans le profil).

## 13. Devis / Parc : Code client & Code auto sur 2 lignes avec recherche base de données
- [x] Disposer **Code client** et **Code auto** sur 2 lignes distinctes.
- [x] Ajouter un bouton/zone de recherche à côté de chaque ligne ouvrant la liste des clients ou des véhicules habituels gérés pour ce client (un client pouvant avoir plusieurs véhicules) afin de sélectionner et pré-remplir directement.

## 14. Aperçu (Preview) des devis et factures avant impression ou partage WhatsApp
- [x] Ajouter une modale/vue **Aperçu** fidèle du devis ou de la facture avant de lancer l'impression PDF ou le partage WhatsApp.

## 15. Compteur numérique sur les devis (créés / reçus)
- [x] Afficher les compteurs chiffrés du nombre de **devis créés** et de **devis reçus** dans l'espace Devis.
