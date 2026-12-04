<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AssistantApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_assistant_chat_validates_message(): void
    {
        $response = $this->postJson('/api/v1/assistant/chat', [
            'lang' => 'fr',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['message']);
    }

    public function test_assistant_chat_uses_local_fallback_when_no_api_key_is_set(): void
    {
        Config::set('services.gemini.key', null);
        Config::set('services.openai.key', null);

        $response = $this->postJson('/api/v1/assistant/chat', [
            'message' => 'Je cherche un véhicule pour la piste avec un budget de 5M FCFA',
            'lang' => 'fr',
        ]);

        $response->assertOk()
            ->assertJsonPath('mode', 'local')
            ->assertJsonStructure([
                'reply',
                'mode',
                'recommended_category',
                'recommended_options',
                'search_filters',
                'vehicles',
                'follow_up_prompts',
            ]);
    }

    public function test_assistant_chat_uses_gemini_when_configured(): void
    {
        Config::set('services.gemini.key', 'test-gemini-key');
        Config::set('services.gemini.model', 'gemini-2.5-flash');
        Config::set('services.openai.key', null);

        $payload = json_encode([
            'reply' => 'Pour rouler à Douala avec 4M FCFA, une citadine japonaise fiable est idéale.',
            'recommended_category' => 'car',
            'recommended_options' => ['Climatisation', 'Boîte automatique'],
            'search_filters' => ['category' => 'car', 'city' => 'Douala', 'max_price' => 4000000],
            'follow_up_prompts' => ['Voir les Toyota à Douala'],
        ]);

        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => $payload],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/assistant/chat', [
            'message' => 'Budget 4M FCFA pour Douala',
            'lang' => 'fr',
        ]);

        $response->assertOk()
            ->assertJsonPath('mode', 'ai')
            ->assertJsonPath('recommended_category', 'car')
            ->assertJsonPath('search_filters.city', 'Douala');
    }
}
