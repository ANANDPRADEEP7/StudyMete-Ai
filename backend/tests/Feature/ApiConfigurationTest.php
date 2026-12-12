<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApiConfigurationTest extends TestCase
{
    use RefreshDatabase;

    public function test_hello_endpoint_returns_consistent_json_structure(): void
    {
        $response = $this->get('/api/hello');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => ['project', 'backend', 'environment'],
            ])
            ->assertJson([
                'success' => true,
                'message' => 'Welcome to StudyMate AI!',
                'data' => [
                    'project' => 'StudyMate AI',
                ],
            ]);
    }

    public function test_health_endpoints_return_app_and_database_status(): void
    {
        foreach (['/api/health', '/api/v1/health'] as $endpoint) {
            $response = $this->get($endpoint);

            $response->assertStatus(200)
                ->assertJsonStructure([
                    'success',
                    'message',
                    'data' => [
                        'status',
                        'app' => ['name', 'environment', 'laravel_version', 'php_version'],
                        'database' => ['connected', 'driver'],
                        'timestamp',
                    ],
                ])
                ->assertJson([
                    'success' => true,
                    'message' => 'API is healthy.',
                    'data' => [
                        'status' => 'ok',
                        'database' => [
                            'connected' => true,
                        ],
                    ],
                ]);
        }
    }

    public function test_unknown_api_route_forces_json_404_response(): void
    {
        $response = $this->get('/api/does-not-exist');

        $response->assertStatus(404)
            ->assertHeader('Content-Type', 'application/json')
            ->assertJson([
                'success' => false,
                'message' => 'Resource not found.',
            ]);
    }

    public function test_method_not_allowed_returns_consistent_json_405(): void
    {
        $response = $this->post('/api/hello');

        $response->assertStatus(405)
            ->assertJson([
                'success' => false,
                'message' => 'Method not allowed.',
            ]);
    }

    public function test_protected_user_route_requires_sanctum_authentication(): void
    {
        $response = $this->get('/api/v1/user');

        $response->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => 'Unauthenticated.',
            ]);
    }

    public function test_protected_user_route_returns_authenticated_user(): void
    {
        $user = User::factory()->create([
            'name' => 'Test Student',
            'email' => 'student@studymate.test',
        ]);

        Sanctum::actingAs($user);

        $response = $this->get('/api/v1/user');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Authenticated user retrieved.',
                'data' => [
                    'id' => $user->id,
                    'name' => 'Test Student',
                    'email' => 'student@studymate.test',
                ],
            ]);
    }

    public function test_cors_headers_are_returned_for_allowed_frontend_origin(): void
    {
        $response = $this->withHeaders([
            'Origin' => 'http://localhost:5173',
        ])->get('/api/health');

        $response->assertStatus(200)
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Credentials', 'true');
    }
}
