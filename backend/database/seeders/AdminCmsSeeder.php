<?php

namespace Database\Seeders;

use App\Models\AdviceArticle;
use App\Models\HomeCard;
use App\Models\SiteSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminCmsSeeder extends Seeder
{
    public function run(): void
    {
        // Compte administrateur par défaut
        User::updateOrCreate(
            ['email' => 'admin@mboaauto.cm'],
            [
                'name' => 'Administrateur MboaAuto',
                'password' => Hash::make('admin1234'),
                'phone' => '+237 699 00 00 01',
                'whatsapp_number' => '237699000001',
                'city' => 'Douala',
                'account_type' => 'concessionnaire',
                'company_name' => 'MboaAuto.cm HQ',
                'is_verified' => true,
                'is_admin' => true,
            ]
        );

        // Paramètres dynamiques du site
        $settings = [
            ['key' => 'site_name', 'value' => 'MboaAuto', 'type' => 'text', 'group' => 'general', 'label' => 'Nom du site'],
            ['key' => 'site_domain_suffix', 'value' => '.cm', 'type' => 'text', 'group' => 'general', 'label' => 'Suffixe du domaine'],
            ['key' => 'header_tagline_fr', 'value' => "Le plus grand marché\nautomobile du Cameroun", 'type' => 'textarea', 'group' => 'general', 'label' => 'Slogan Header (FR)'],
            ['key' => 'header_tagline_en', 'value' => "Cameroon’s largest\nautomotive marketplace", 'type' => 'textarea', 'group' => 'general', 'label' => 'Slogan Header (EN)'],
            ['key' => 'maintenance_mode', 'value' => '0', 'type' => 'boolean', 'group' => 'general', 'label' => 'Bannière maintenance'],
            ['key' => 'announcement_banner_fr', 'value' => '', 'type' => 'text', 'group' => 'general', 'label' => 'Bannière d’annonce (FR)'],
            ['key' => 'announcement_banner_en', 'value' => '', 'type' => 'text', 'group' => 'general', 'label' => 'Bannière d’annonce (EN)'],

            ['key' => 'hero_title_fr', 'value' => 'Sois mobile.', 'type' => 'text', 'group' => 'hero', 'label' => 'Titre Hero (FR)'],
            ['key' => 'hero_title_en', 'value' => 'Stay mobile.', 'type' => 'text', 'group' => 'hero', 'label' => 'Titre Hero (EN)'],
            ['key' => 'hero_subtitle_fr', 'value' => 'Trouve le meilleur pour toi — sur la plus grande plateforme camerounaise', 'type' => 'textarea', 'group' => 'hero', 'label' => 'Sous-titre Hero (FR)'],
            ['key' => 'hero_subtitle_en', 'value' => 'Find what suits you best — on Cameroon’s largest car marketplace', 'type' => 'textarea', 'group' => 'hero', 'label' => 'Sous-titre Hero (EN)'],
            ['key' => 'hero_image_url', 'value' => 'https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1600&q=80', 'type' => 'image', 'group' => 'hero', 'label' => 'Image Hero'],

            ['key' => 'show_selected_categories', 'value' => '1', 'type' => 'boolean', 'group' => 'home', 'label' => 'Afficher Catégories sélectionnées'],
            ['key' => 'show_popular_categories', 'value' => '1', 'type' => 'boolean', 'group' => 'home', 'label' => 'Afficher Catégories populaires'],
            ['key' => 'show_body_types', 'value' => '1', 'type' => 'boolean', 'group' => 'home', 'label' => 'Afficher Carrosseries'],
            ['key' => 'show_brands_section', 'value' => '1', 'type' => 'boolean', 'group' => 'home', 'label' => 'Afficher Marques populaires'],
            ['key' => 'show_featured_section', 'value' => '1', 'type' => 'boolean', 'group' => 'home', 'label' => 'Afficher Véhicules à la une'],

            ['key' => 'footer_description_fr', 'value' => 'La place de marché automobile N°1 au Cameroun. Achetez et vendez vos véhicules à Douala, Yaoundé, Bafoussam et partout au pays.', 'type' => 'textarea', 'group' => 'footer', 'label' => 'Description Footer (FR)'],
            ['key' => 'footer_description_en', 'value' => 'Cameroon’s #1 automotive marketplace. Buy and sell vehicles in Douala, Yaoundé, Bafoussam and nationwide.', 'type' => 'textarea', 'group' => 'footer', 'label' => 'Description Footer (EN)'],
            ['key' => 'footer_address_1', 'value' => 'Douala — Bonapriso / Akwa', 'type' => 'text', 'group' => 'contact', 'label' => 'Adresse 1'],
            ['key' => 'footer_address_2', 'value' => 'Yaoundé — Bastos / Mvan', 'type' => 'text', 'group' => 'contact', 'label' => 'Adresse 2'],
            ['key' => 'contact_phone', 'value' => '+237 699 00 00 01', 'type' => 'text', 'group' => 'contact', 'label' => 'Téléphone support'],
            ['key' => 'contact_email', 'value' => 'contact@mboaauto.cm', 'type' => 'text', 'group' => 'contact', 'label' => 'Email support'],
            ['key' => 'contact_whatsapp', 'value' => '237699000001', 'type' => 'text', 'group' => 'contact', 'label' => 'WhatsApp support'],
            ['key' => 'footer_popular_cities', 'value' => json_encode(['Douala', 'Yaoundé', 'Bafoussam', 'Garoua', 'Kribi', 'Limbé']), 'type' => 'json', 'group' => 'footer', 'label' => 'Villes populaires du Footer'],
        ];

        foreach ($settings as $setting) {
            SiteSetting::firstOrCreate(['key' => $setting['key']], $setting);
        }

        // Cartes d'accueil dynamiques
        if (HomeCard::count() === 0) {
            $selectedCategories = [
                ['title_fr' => 'Électrique', 'title_en' => 'Electric', 'subtitle_fr' => 'Écologiques', 'subtitle_en' => 'Eco-friendly', 'query_url' => '/recherche?fuel_type=electrique', 'image_url' => 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#1D2B53]', 'icon_name' => 'BatteryCharging'],
                ['title_fr' => 'Arrivage Europe', 'title_en' => 'Europe Import', 'subtitle_fr' => 'Dédouanés à Douala', 'subtitle_en' => 'Cleared in Douala', 'query_url' => '/recherche?condition=import_europe', 'image_url' => 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#131418]', 'icon_name' => 'Wallet'],
                ['title_fr' => 'Voiture neuve', 'title_en' => 'New cars', 'subtitle_fr' => 'Frais et brillant', 'subtitle_en' => 'Fresh & shiny', 'query_url' => '/recherche?condition=neuf', 'image_url' => 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#131418]', 'icon_name' => 'Star'],
                ['title_fr' => '4x4 & Pick-up', 'title_en' => '4x4 & Pick-up', 'subtitle_fr' => 'Robustes partout', 'subtitle_en' => 'Built for all roads', 'query_url' => '/recherche?vehicle_type=pickup', 'image_url' => 'https://images.unsplash.com/photo-1559416523-140ddc3d238c?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#1D2B53]', 'icon_name' => 'Truck'],
                ['title_fr' => 'E-Bikes', 'title_en' => 'E-Bikes', 'subtitle_fr' => 'Plus de mouvement', 'subtitle_en' => 'More movement', 'query_url' => '/recherche?vehicle_type=moto&ev=1', 'image_url' => 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#1D2B53]', 'icon_name' => 'Plug'],
                ['title_fr' => 'Motos', 'title_en' => 'Motorbikes', 'subtitle_fr' => 'Ressentir la liberté', 'subtitle_en' => 'Feel the freedom', 'query_url' => '/recherche?vehicle_type=moto', 'image_url' => 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#131418]', 'icon_name' => 'Bike'],
                ['title_fr' => 'Transporter', 'title_en' => 'Transporter', 'subtitle_fr' => 'Utile et efficace', 'subtitle_en' => 'Useful and efficient', 'query_url' => '/recherche?vehicle_type=utility', 'image_url' => 'https://images.unsplash.com/photo-1586191582151-f73872dfd183?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#131418]', 'icon_name' => 'Package'],
                ['title_fr' => 'Campeur', 'title_en' => 'Camper', 'subtitle_fr' => 'Prêt pour les vacances', 'subtitle_en' => 'Ready for holidays', 'query_url' => '/recherche?vehicle_type=camper', 'image_url' => 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=500&q=75', 'tint_class' => 'bg-[#131418]', 'icon_name' => 'Umbrella'],
            ];

            foreach ($selectedCategories as $idx => $card) {
                HomeCard::firstOrCreate(
                    ['section' => 'selected_category', 'title_fr' => $card['title_fr']],
                    array_merge($card, [
                        'sort_order' => $idx + 1,
                        'is_active' => true,
                    ])
                );
            }

            $popularCategories = [
                [
                    'title_fr' => 'Familiales',
                    'title_en' => 'Family',
                    'query_url' => '/recherche?body_type=suv',
                    'image_url' => 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=600&q=75',
                    'tags_fr' => ['à partir de 2016', 'à 150 000 km', 'SUV / 7 places'],
                    'tags_en' => ['from 2016', 'up to 150 000 km', 'SUV / 7 seats'],
                ],
                [
                    'title_fr' => 'Premières',
                    'title_en' => 'First cars',
                    'query_url' => '/recherche?price_max=6500000',
                    'image_url' => 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=600&q=75',
                    'tags_fr' => ['à partir de 2014', '< 6 500 000 FCFA', 'Faible conso'],
                    'tags_en' => ['from 2014', '< 6 500 000 FCFA', 'Low consumption'],
                ],
                [
                    'title_fr' => 'Luxe',
                    'title_en' => 'Luxury',
                    'query_url' => '/recherche?price_min=15000000',
                    'image_url' => 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=600&q=75',
                    'tags_fr' => ['à partir de 2018', 'à partir de 15M FCFA', 'Caméra 360°'],
                    'tags_en' => ['from 2018', 'from 15M FCFA', '360° Camera'],
                ],
                [
                    'title_fr' => 'Écologiques',
                    'title_en' => 'Eco-friendly',
                    'query_url' => '/recherche?ev=1',
                    'image_url' => 'https://images.unsplash.com/photo-1593941707882-a5bba14938c7?auto=format&fit=crop&w=600&q=75',
                    'tags_fr' => ['Électrique / Hybride', 'à partir de 2020', 'à 60 000 km', '+1'],
                    'tags_en' => ['Electric / Hybrid', 'from 2020', 'up to 60 000 km', '+1'],
                ],
                [
                    'title_fr' => 'Domicile-travail',
                    'title_en' => 'Commuters',
                    'query_url' => '/recherche?body_type=berline',
                    'image_url' => 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=600&q=75',
                    'tags_fr' => ['Berline, Break', 'à partir de 2019', '6M - 15M FCFA', 'à 100 000 km'],
                    'tags_en' => ['Saloon, Estate', 'from 2019', '6M - 15M FCFA', 'up to 100 000 km'],
                ],
                [
                    'title_fr' => 'Citadines',
                    'title_en' => 'City cars',
                    'query_url' => '/recherche?body_type=citadine',
                    'image_url' => 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=600&q=75',
                    'tags_fr' => ['<= 10M FCFA', 'Citadine, Coupé', "Carnet d'entretien", '+3'],
                    'tags_en' => ['<= 10M FCFA', 'Small, Coupe', 'Service book', '+3'],
                ],
            ];

            foreach ($popularCategories as $idx => $card) {
                HomeCard::firstOrCreate(
                    ['section' => 'popular_category', 'title_fr' => $card['title_fr']],
                    array_merge($card, [
                        'sort_order' => $idx + 1,
                        'is_active' => true,
                    ])
                );
            }

            $bodyTypes = [
                ['key_slug' => 'berline', 'title_fr' => 'Berline', 'title_en' => 'Sedan', 'query_url' => '/recherche?body_type=berline'],
                ['key_slug' => 'pickup', 'title_fr' => 'Pick-up 4x4', 'title_en' => 'Pick-up 4x4', 'query_url' => '/recherche?body_type=pickup'],
                ['key_slug' => 'break', 'title_fr' => 'Break', 'title_en' => 'Estate', 'query_url' => '/recherche?body_type=break'],
                ['key_slug' => 'cabriolet', 'title_fr' => 'Cabriolet/Roadster', 'title_en' => 'Convertible', 'query_url' => '/recherche?body_type=cabriolet'],
                ['key_slug' => 'suv', 'title_fr' => 'SUV/Off-road', 'title_en' => 'SUV/Off-road', 'query_url' => '/recherche?body_type=suv'],
                ['key_slug' => 'coupe', 'title_fr' => 'Voiture de sport/Coupé', 'title_en' => 'Sports/Coupe', 'query_url' => '/recherche?body_type=coupe'],
                ['key_slug' => 'monospace', 'title_fr' => 'Monospace/Ludospace', 'title_en' => 'MPV/Minivan', 'query_url' => '/recherche?body_type=monospace'],
                ['key_slug' => 'citadine', 'title_fr' => 'Citadine', 'title_en' => 'City car', 'query_url' => '/recherche?body_type=citadine'],
            ];

            foreach ($bodyTypes as $idx => $card) {
                HomeCard::firstOrCreate(
                    ['section' => 'body_type', 'title_fr' => $card['title_fr']],
                    array_merge($card, [
                        'subtitle_fr' => 'Voir les offres',
                        'subtitle_en' => 'View offers',
                        'sort_order' => $idx + 1,
                        'is_active' => true,
                    ])
                );
            }
        }

        // Articles Conseils & Code de la route
        if (AdviceArticle::count() === 0) {
            $articles = [
                [
                    'category' => 'code_route',
                    'title' => 'Limitations de vitesse au Cameroun',
                    'summary' => 'Respectez les vitesses maximales pour éviter les amendes et réduire les risques d’accident.',
                    'content' => "• En agglomération : 60 km/h maximum (50 km/h dans les zones scolaires et marchés).\n• Hors agglomération (routes nationales bitumées) : 90 à 110 km/h selon la signalisation.\n• Poids lourds et transport en commun : 80 km/h maximum hors agglomération.\n• Par temps de pluie : réduisez votre vitesse de 20 km/h et doublez les distances de sécurité.",
                ],
                [
                    'category' => 'code_route',
                    'title' => 'Documents obligatoires à bord du véhicule',
                    'summary' => 'La liste complète des pièces exigées lors d’un contrôle routier au Cameroun.',
                    'content' => "• Permis de conduire valide correspondant à la catégorie du véhicule.\n• Carte grise originale (certificat d’immatriculation).\n• Attestation d’assurance automobile en cours de validité + vignette d’assurance.\n• Certificat de visite technique à jour.\n• Vignette automobile (impôt libératoire / taxe à l’essieu selon le cas).\n• Extincteur, triangle de présignalisation et gilet réfléchissant.",
                ],
                [
                    'category' => 'code_route',
                    'title' => 'Priorité, dépassements et ceinture de sécurité',
                    'summary' => 'Règles fondamentales du code de la route CEMAC applicables au quotidien.',
                    'content' => "• Priorité à droite aux intersections sans signalisation.\n• Dans un rond-point, la priorité appartient aux véhicules déjà engagés sur l’anneau.\n• Dépassement strictement interdit sur ligne continue, en sommet de côte, dans un virage sans visibilité et sur les passages piétons.\n• Port de la ceinture obligatoire à l’avant comme à l’arrière ; téléphone au volant strictement interdit sans kit mains-libres.",
                ],
                [
                    'category' => 'entretien',
                    'title' => 'Quand faire la vidange moteur ?',
                    'summary' => 'Préservez la durée de vie de votre moteur face à la poussière et aux embouteillages.',
                    'content' => "• Huile minérale : tous les 5 000 km.\n• Huile semi-synthétique : tous les 7 500 km.\n• Huile 100 % synthétique : tous les 10 000 km.\n• Changez systématiquement le filtre à huile à chaque vidange, et vérifiez le filtre à air tous les 5 000 km sur les routes poussiéreuses.",
                ],
                [
                    'category' => 'entretien',
                    'title' => 'Vérification des pneus et du freinage',
                    'summary' => 'Évitez l’aquaplaning et les éclatements sur autoroute.',
                    'content' => "• Contrôlez la pression des pneus à froid une fois par mois (y compris la roue de secours).\n• Profondeur minimale légale des sculptures : 1,6 mm (recommandé : 3 mm avant la saison des pluies).\n• Faites vérifier vos plaquettes de frein dès qu’un grincement apparaît ou tous les 20 000 km.",
                ],
                [
                    'category' => 'securite',
                    'title' => 'Préparer son véhicule pour la visite technique',
                    'summary' => 'Les points de contrôle indispensables pour réussir du premier coup.',
                    'content' => "• Éclairage complet : phares, clignotants, feux stop et feux de recul.\n• État des pneus, absence de fissure sur le pare-brise et essuie-glaces fonctionnels.\n• Frein à main efficace et absence de fuite d’huile importante sous le moteur.\n• Présence du triangle de sécurité, du gilet et de l’extincteur valide.",
                ],
            ];

            foreach ($articles as $idx => $article) {
                AdviceArticle::create(array_merge($article, [
                    'is_published' => true,
                    'sort_order' => $idx + 1,
                ]));
            }
        }
    }
}
