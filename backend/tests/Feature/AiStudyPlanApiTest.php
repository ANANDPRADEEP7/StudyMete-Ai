<?php

namespace Tests\Feature;

use App\Models\StudyPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AiStudyPlanApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_study_plans(): void
    {
        $this->getJson('/api/v1/study-plans')->assertStatus(401);
        $this->postJson('/api/v1/study-plans/generate', [])->assertStatus(401);
    }

    public function test_generate_returns_503_when_ai_api_key_is_not_configured(): void
    {
        Config::set('services.ai.api_key', '');
        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $examDate = Carbon::today()->addDays(4)->toDateString();

        $response = $this->postJson('/api/v1/study-plans/generate', [
            'subject_name' => 'Algorithms',
            'exam_date' => $examDate,
            'available_hours_per_day' => 3,
            'topics' => 'Trees, Graphs, Dynamic Programming',
            'preparation_level' => 'Intermediate',
            'preferred_session_duration' => 45,
        ]);

        $response->assertStatus(503)
            ->assertJson([
                'success' => false,
            ]);
    }

    public function test_generate_validates_inputs_and_rejects_past_exam_date(): void
    {
        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $this->postJson('/api/v1/study-plans/generate', [
            'subject_name' => '',
            'exam_date' => Carbon::yesterday()->toDateString(),
            'available_hours_per_day' => 0,
            'topics' => [],
            'preparation_level' => 'Expert',
            'preferred_session_duration' => 5,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'subject_name',
                'exam_date',
                'available_hours_per_day',
                'topics',
                'preparation_level',
                'preferred_session_duration',
            ]);
    }

    public function test_ai_generation_and_saving_persists_plan_and_enforces_ownership(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'test-server-secret-key');
        Config::set('services.ai.model', 'gemini-2.5-flash');

        $today = Carbon::today()->toDateString();
        $day2 = Carbon::today()->addDay()->toDateString();
        $examDate = Carbon::today()->addDays(2)->toDateString();

        $aiPayload = [
            'plan_title' => 'Algorithms 3-Day Exam Sprint',
            'summary' => 'Focused plan balancing core theory, practice problems, and final revision.',
            'break_strategy' => 'Take a 10-minute screen-free break after every 45-minute block.',
            'topic_distribution' => [
                [
                    'topic' => 'Trees & Graphs',
                    'allocated_hours' => 4.5,
                    'priority' => 'High',
                    'rationale' => 'High exam weightage.',
                ],
                [
                    'topic' => 'Dynamic Programming',
                    'allocated_hours' => 4.5,
                    'priority' => 'High',
                    'rationale' => 'Requires iterative problem practice.',
                ],
            ],
            'daily_schedules' => [
                [
                    'day_number' => 1,
                    'date' => $today,
                    'focus_theme' => 'Graph Traversals & Trees',
                    'learning_objectives' => ['Master BFS/DFS complexity', 'Solve 4 tree problems'],
                    'sessions' => [
                        [
                            'session_number' => 1,
                            'type' => 'study',
                            'topic' => 'Trees & Graphs',
                            'duration_minutes' => 45,
                            'activity' => 'Review traversal notes and invariants.',
                            'break_after_minutes' => 10,
                        ],
                        [
                            'session_number' => 2,
                            'type' => 'practice',
                            'topic' => 'Trees & Graphs',
                            'duration_minutes' => 45,
                            'activity' => 'Solve 4 timed past-paper graph questions.',
                            'break_after_minutes' => 15,
                        ],
                    ],
                    'breaks_recommendation' => '10-minute walk between blocks.',
                ],
                [
                    'day_number' => 2,
                    'date' => $day2,
                    'focus_theme' => 'Dynamic Programming & Revision',
                    'learning_objectives' => ['Write recurrence relations cleanly'],
                    'sessions' => [
                        [
                            'session_number' => 1,
                            'type' => 'revision',
                            'topic' => 'Dynamic Programming',
                            'duration_minutes' => 45,
                            'activity' => 'Revise memoization and tabulation templates.',
                            'break_after_minutes' => 10,
                        ],
                    ],
                    'breaks_recommendation' => 'Stretch and hydrate for 10 minutes.',
                ],
            ],
            'final_revision_schedule' => [
                [
                    'date' => $examDate,
                    'focus' => 'Final Formula & Edge-Case Review',
                    'revision_topics' => ['Trees & Graphs', 'Dynamic Programming'],
                    'mock_practice' => '30-minute timed mixed problem set.',
                    'checklist' => ['Review time complexities', 'Rest well before exam'],
                ],
            ],
            'study_tips' => ['Practice writing code on paper before checking solutions.'],
        ];

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => json_encode($aiPayload)],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $student = User::factory()->create();
        $otherStudent = User::factory()->create();
        Sanctum::actingAs($student);

        $generateResponse = $this->postJson('/api/v1/study-plans/generate', [
            'subject_name' => 'Algorithms',
            'exam_date' => $examDate,
            'available_hours_per_day' => 3,
            'topics' => 'Trees & Graphs, Dynamic Programming',
            'preparation_level' => 'Intermediate',
            'preferred_session_duration' => 45,
        ]);

        $generateResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'AI study plan generated successfully.',
                'data' => [
                    'subject_name' => 'Algorithms',
                    'exam_date' => $examDate,
                    'plan_title' => 'Algorithms 3-Day Exam Sprint',
                ],
            ]);

        // Ensure API key is never leaked in response
        $this->assertStringNotContainsString('test-server-secret-key', $generateResponse->getContent());

        // Save plan to MySQL
        $saveResponse = $this->postJson('/api/v1/study-plans', $generateResponse->json('data'));
        $saveResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Study plan saved successfully.',
            ]);

        $planId = $saveResponse->json('data.id');

        // List & view
        $this->getJson('/api/v1/study-plans')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/v1/study-plans/{$planId}")
            ->assertStatus(200)
            ->assertJsonPath('data.plan_title', 'Algorithms 3-Day Exam Sprint');

        // Other student cannot view or delete
        Sanctum::actingAs($otherStudent);
        $this->getJson("/api/v1/study-plans/{$planId}")->assertStatus(403);
        $this->deleteJson("/api/v1/study-plans/{$planId}")->assertStatus(403);

        // Owner deletes plan
        Sanctum::actingAs($student);
        $this->deleteJson("/api/v1/study-plans/{$planId}")
            ->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertDatabaseMissing('study_plans', ['id' => $planId]);
    }

    public function test_ai_plan_extending_beyond_exam_date_is_rejected(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'test-server-secret-key');

        $today = Carbon::today()->toDateString();
        $examDate = Carbon::today()->addDays(2)->toDateString();
        $pastExamDate = Carbon::today()->addDays(5)->toDateString();

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                [
                                    'text' => json_encode([
                                        'plan_title' => 'Invalid Overflow Plan',
                                        'topic_distribution' => [['topic' => 'Unit 1', 'allocated_hours' => 2]],
                                        'daily_schedules' => [
                                            [
                                                'day_number' => 1,
                                                'date' => $pastExamDate,
                                                'learning_objectives' => ['Objective'],
                                                'sessions' => [['session_number' => 1, 'type' => 'study', 'topic' => 'Unit 1', 'duration_minutes' => 45]],
                                            ],
                                        ],
                                        'final_revision_schedule' => [
                                            ['date' => $today, 'focus' => 'Review', 'revision_topics' => ['Unit 1']],
                                        ],
                                    ]),
                                ],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $this->postJson('/api/v1/study-plans/generate', [
            'subject_name' => 'Physics',
            'exam_date' => $examDate,
            'available_hours_per_day' => 2,
            'topics' => ['Unit 1'],
            'preparation_level' => 'Beginner',
            'preferred_session_duration' => 45,
        ])
            ->assertStatus(502)
            ->assertJson(['success' => false]);

        $this->assertSame(0, StudyPlan::count());
    }

    public function test_upstream_ai_http_failure_is_handled_gracefully(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'test-server-secret-key');

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response(['error' => 'Rate limited'], 429),
        ]);

        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $this->postJson('/api/v1/study-plans/generate', [
            'subject_name' => 'Chemistry',
            'exam_date' => Carbon::today()->addDays(3)->toDateString(),
            'available_hours_per_day' => 2,
            'topics' => ['Organic'],
            'preparation_level' => 'Intermediate',
            'preferred_session_duration' => 45,
        ])
            ->assertStatus(502)
            ->assertJson([
                'success' => false,
                'message' => 'AI provider rate limit exceeded. Please wait a moment and try again.',
            ]);
    }
}
