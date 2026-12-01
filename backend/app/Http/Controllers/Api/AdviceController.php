<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdviceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $category = $request->string('category')->trim()->toString();
        $search = mb_strtolower($request->string('q')->trim()->toString());

        $articles = collect([
            [
                'id' => 1,
                'category' => 'code_route',
                'title' => 'Limitations de vitesse au Cameroun',
                'summary' => 'Respectez les vitesses maximales pour éviter les amendes et réduire les risques d’accident.',
                'content' => "• En agglomération : 60 km/h maximum (50 km/h dans les zones scolaires et marchés).\n• Hors agglomération (routes nationales bitumées) : 90 à 110 km/h selon la signalisation.\n• Poids lourds et transport en commun : 80 km/h maximum hors agglomération.\n• Par temps de pluie : réduisez votre vitesse de 20 km/h et doublez les distances de sécurité.",
            ],
            [
                'id' => 2,
                'category' => 'code_route',
                'title' => 'Documents obligatoires à bord du véhicule',
                'summary' => 'La liste complète des pièces exigées lors d’un contrôle routier au Cameroun.',
                'content' => "• Permis de conduire valide correspondant à la catégorie du véhicule.\n• Carte grise originale (certificat d’immatriculation).\n• Attestation d’assurance automobile en cours de validité + vignette d’assurance.\n• Certificat de visite technique à jour.\n• Vignette automobile (impôt libératoire / taxe à l’essieu selon le cas).\n• Extincteur, triangle de présignalisation et gilet réfléchissant.",
            ],
            [
                'id' => 3,
                'category' => 'code_route',
                'title' => 'Priorité, dépassements et ceinture de sécurité',
                'summary' => 'Règles fondamentales du code de la route CEMAC applicables au quotidien.',
                'content' => "• Priorité à droite aux intersections sans signalisation.\n• Dans un rond-point, la priorité appartient aux véhicules déjà engagés sur l’anneau.\n• Dépassement strictement interdit sur ligne continue, en sommet de côte, dans un virage sans visibilité et sur les passages piétons.\n• Port de la ceinture obligatoire à l’avant comme à l’arrière ; téléphone au volant strictement interdit sans kit mains-libres.",
            ],
            [
                'id' => 4,
                'category' => 'entretien',
                'title' => 'Quand faire la vidange moteur ?',
                'summary' => 'Préservez la durée de vie de votre moteur face à la poussière et aux embouteillages.',
                'content' => "• Huile minérale : tous les 5 000 km.\n• Huile semi-synthétique : tous les 7 500 km.\n• Huile 100 % synthétique : tous les 10 000 km.\n• Changez systématiquement le filtre à huile à chaque vidange, et vérifiez le filtre à air tous les 5 000 km sur les routes poussiéreuses.",
            ],
            [
                'id' => 5,
                'category' => 'entretien',
                'title' => 'Vérification des pneus et du freinage',
                'summary' => 'Évitez l’aquaplaning et les éclatements sur autoroute.',
                'content' => "• Contrôlez la pression des pneus à froid une fois par mois (y compris la roue de secours).\n• Profondeur minimale légale des sculptures : 1,6 mm (recommandé : 3 mm avant la saison des pluies).\n• Faites vérifier vos plaquettes de frein dès qu’un grincement apparaît ou tous les 20 000 km.",
            ],
            [
                'id' => 6,
                'category' => 'securite',
                'title' => 'Préparer son véhicule pour la visite technique',
                'summary' => 'Les points de contrôle indispensables pour réussir du premier coup.',
                'content' => "• Éclairage complet : phares, clignotants, feux stop et feux de recul.\n• État des pneus, absence de fissure sur le pare-brise et essuie-glaces fonctionnels.\n• Frein à main efficace et absence de fuite d’huile importante sous le moteur.\n• Présence du triangle de sécurité, du gilet et de l’extincteur valide.",
            ],
        ]);

        if ($category !== '') {
            $articles = $articles->where('category', $category);
        }

        if ($search !== '') {
            $articles = $articles->filter(function ($item) use ($search) {
                return str_contains(mb_strtolower($item['title']), $search)
                    || str_contains(mb_strtolower($item['summary']), $search)
                    || str_contains(mb_strtolower($item['content']), $search);
            });
        }

        return response()->json(['articles' => $articles->values()]);
    }
}
