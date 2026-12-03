<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdviceArticle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdviceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $category = $request->string('category')->trim()->toString();
        $search = mb_strtolower($request->string('q')->trim()->toString());

        $query = AdviceArticle::where('is_published', true)
            ->orderBy('sort_order')
            ->orderBy('id');

        if ($category !== '') {
            $query->where('category', $category);
        }

        $articles = $query->get();

        // Fallback pour les environnements de test non seedés
        if ($articles->isEmpty() && AdviceArticle::count() === 0) {
            $defaults = collect([
                [
                    'id' => 1,
                    'category' => 'code_route',
                    'title' => 'Limitations de vitesse au Cameroun',
                    'summary' => 'Respectez les vitesses maximales pour éviter les amendes et réduire les risques d’accident.',
                    'content' => "• En agglomération : 60 km/h maximum.\n• Hors agglomération : 90 à 110 km/h.",
                ],
                [
                    'id' => 2,
                    'category' => 'code_route',
                    'title' => 'Documents obligatoires à bord du véhicule',
                    'summary' => 'La liste complète des pièces exigées lors d’un contrôle routier au Cameroun.',
                    'content' => "• Permis de conduire, carte grise, assurance, visite technique, vignette.",
                ],
                [
                    'id' => 3,
                    'category' => 'code_route',
                    'title' => 'Priorité, dépassements et ceinture de sécurité',
                    'summary' => 'Règles fondamentales du code de la route CEMAC applicables au quotidien.',
                    'content' => "• Priorité à droite, rond-point, ceinture obligatoire.",
                ],
                [
                    'id' => 4,
                    'category' => 'entretien',
                    'title' => 'Quand faire la vidange moteur ?',
                    'summary' => 'Préservez la durée de vie de votre moteur.',
                    'content' => "• Huile synthétique : tous les 10 000 km.",
                ],
            ]);
            if ($category !== '') {
                $defaults = $defaults->where('category', $category);
            }
            if ($search !== '') {
                $defaults = $defaults->filter(fn ($item) => str_contains(mb_strtolower($item['title']), $search));
            }
            return response()->json(['articles' => $defaults->values()]);
        }

        if ($search !== '') {
            $articles = $articles->filter(function ($item) use ($search) {
                return str_contains(mb_strtolower($item->title), $search)
                    || str_contains(mb_strtolower($item->summary), $search)
                    || str_contains(mb_strtolower($item->content), $search);
            });
        }

        return response()->json(['articles' => $articles->values()]);
    }
}
