<?php

namespace Tests\Feature;

use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AiAdvancedFeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_ai_endpoints_require_authentication_and_server_api_key(): void
    {
        $this->postJson('/api/v1/ai/assistant/chat', ['message' => 'What is BFS?'])->assertStatus(401);
        $this->postJson('/api/v1/ai/recommendations/generate')->assertStatus(401);
        $this->postJson('/api/v1/ai/quizzes/generate', [])->assertStatus(401);
        $this->postJson('/api/v1/ai/summaries/generate', [])->assertStatus(401);

        Config::set('services.ai.api_key', '');
        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $this->postJson('/api/v1/ai/assistant/chat', [
            'message' => 'Explain recursion',
            'mode' => 'concept',
        ])->assertStatus(503);
    }

    public function test_ai_study_assistant_chatbot_multi_turn_and_isolation(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'secret-ai-key');
        Config::set('services.ai.model', 'gemini-2.5-flash');

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::sequence()
                ->push([
                    'candidates' => [
                        ['content' => ['parts' => [['text' => 'Binary search splits a sorted array in half each step (O(log n)).']]]],
                    ],
                ], 200)
                ->push([
                    'candidates' => [
                        ['content' => ['parts' => [['text' => 'Practice Q1: What is the worst-case time complexity of binary search?']]]],
                    ],
                ], 200),
        ]);

        $student = User::factory()->create();
        $otherStudent = User::factory()->create();
        $subject = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Algorithms',
            'subject_code' => 'CS201',
            'color' => '#4f46e5',
        ]);

        Sanctum::actingAs($student);

        $turn1 = $this->postJson('/api/v1/ai/assistant/chat', [
            'subject_id' => $subject->id,
            'mode' => 'concept',
            'message' => 'Explain binary search',
        ]);

        $turn1->assertStatus(200)
            ->assertJsonPath('data.reply.role', 'assistant')
            ->assertJsonPath('data.conversation.messages_count', 2);

        $this->assertStringNotContainsString('secret-ai-key', $turn1->getContent());

        $conversationId = $turn1->json('data.conversation.id');

        $turn2 = $this->postJson('/api/v1/ai/assistant/chat', [
            'conversation_id' => $conversationId,
            'mode' => 'practice',
            'message' => 'Give me a practice question on it',
        ]);

        $turn2->assertStatus(200)
            ->assertJsonPath('data.conversation.messages_count', 4);

        // Other student cannot view or delete conversation
        Sanctum::actingAs($otherStudent);
        $this->getJson("/api/v1/ai/assistant/conversations/{$conversationId}")->assertStatus(403);
        $this->deleteJson("/api/v1/ai/assistant/conversations/{$conversationId}")->assertStatus(403);

        // Owner deletes conversation
        Sanctum::actingAs($student);
        $this->deleteJson("/api/v1/ai/assistant/conversations/{$conversationId}")->assertStatus(200);
        $this->assertDatabaseMissing('ai_chat_conversations', ['id' => $conversationId]);
    }

    public function test_smart_study_recommendations_analyzes_real_workload_and_isolates_user(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'secret-ai-key');

        $student = User::factory()->create();
        $otherStudent = User::factory()->create();
        Sanctum::actingAs($student);

        // Empty student gets 422 prompt to add subjects/tasks first
        $this->postJson('/api/v1/ai/recommendations/generate')->assertStatus(422);

        $subject = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Operating Systems',
            'subject_code' => 'CS301',
            'color' => '#059669',
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $subject->id,
            'title' => 'Deadlock Lab',
            'priority' => 'High',
            'status' => 'Pending',
            'due_date' => Carbon::yesterday()->toDateString(),
        ]);

        $today = Carbon::today()->toDateString();

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                [
                                    'text' => json_encode([
                                        'summary' => 'CS301 has an overdue high-priority lab that needs immediate attention.',
                                        'subjects_needing_attention' => [
                                            [
                                                'subject_id' => $subject->id,
                                                'subject_code' => 'CS301',
                                                'subject_name' => 'Operating Systems',
                                                'urgency' => 'High',
                                                'reason' => '1 overdue task and 0 recent study hours.',
                                                'recommended_action' => 'Schedule a focused 90-minute catch-up block today.',
                                            ],
                                        ],
                                        'priority_tasks' => [
                                            [
                                                'task_title' => 'Deadlock Lab',
                                                'subject_code' => 'CS301',
                                                'due_date' => Carbon::yesterday()->toDateString(),
                                                'reason' => 'Overdue high-priority task.',
                                            ],
                                        ],
                                        'recommended_sessions' => [
                                            [
                                                'subject_id' => $subject->id,
                                                'subject_code' => 'CS301',
                                                'subject_name' => 'Operating Systems',
                                                'recommended_date' => $today,
                                                'start_time' => '16:00',
                                                'end_time' => '17:30',
                                                'topic' => 'Deadlock Prevention & Lab Catch-Up',
                                                'rationale' => 'Clears overdue backlog.',
                                            ],
                                        ],
                                        'study_strategy_tips' => ['Complete overdue labs before starting new reading.'],
                                    ]),
                                ],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $response = $this->postJson('/api/v1/ai/recommendations/generate');

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'context_snapshot' => [
                        'total_subjects' => 1,
                        'incomplete_tasks_count' => 1,
                        'overdue_tasks_count' => 1,
                    ],
                ],
            ]);

        $recId = $response->json('data.id');

        Sanctum::actingAs($otherStudent);
        $this->deleteJson("/api/v1/ai/recommendations/{$recId}")->assertStatus(403);

        Sanctum::actingAs($student);
        $this->getJson('/api/v1/ai/recommendations')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.snapshot.overdue_tasks_count', 1);
    }

    public function test_ai_quiz_generator_hides_answers_until_submitted_and_tracks_scores(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'secret-ai-key');

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                [
                                    'text' => json_encode([
                                        'title' => 'SQL Indexing Quiz',
                                        'questions' => [
                                            [
                                                'id' => 1,
                                                'question' => 'Which structure is most commonly used for database indexes?',
                                                'options' => ['A' => 'Stack', 'B' => 'B-Tree', 'C' => 'Queue', 'D' => 'Linked List'],
                                                'correct_option' => 'B',
                                                'explanation' => 'B-Trees keep keys sorted and allow logarithmic lookups.',
                                            ],
                                            [
                                                'id' => 2,
                                                'question' => 'Which SQL clause filters grouped rows?',
                                                'options' => ['A' => 'WHERE', 'B' => 'ORDER BY', 'C' => 'HAVING', 'D' => 'LIMIT'],
                                                'correct_option' => 'C',
                                                'explanation' => 'HAVING filters aggregated groups after GROUP BY.',
                                            ],
                                            [
                                                'id' => 3,
                                                'question' => 'Which normal form removes transitive dependencies?',
                                                'options' => ['A' => '1NF', 'B' => '2NF', 'C' => '3NF', 'D' => '0NF'],
                                                'correct_option' => 'C',
                                                'explanation' => '3NF requires non-key attributes depend only on the key.',
                                            ],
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
        $otherStudent = User::factory()->create();
        Sanctum::actingAs($student);

        $createRes = $this->postJson('/api/v1/ai/quizzes/generate', [
            'topic' => 'SQL Indexing & Normalization',
            'difficulty' => 'Medium',
            'question_count' => 3,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('data.question_count', 3)
            ->assertJsonPath('data.score', null);

        // Answer key must NOT be exposed before submission
        $this->assertArrayNotHasKey('correct_option', $createRes->json('data.questions.0'));

        $quizId = $createRes->json('data.id');

        // Submit 2 right, 1 wrong -> 66.67%
        $submitRes = $this->postJson("/api/v1/ai/quizzes/{$quizId}/submit", [
            'answers' => [
                '1' => 'B',
                '2' => 'C',
                '3' => 'A',
            ],
        ]);

        $submitRes->assertStatus(200)
            ->assertJsonPath('data.score', 2)
            ->assertJsonPath('data.questions.0.correct_option', 'B');
        $this->assertEquals(66.67, $submitRes->json('data.percentage'));

        // Cross-user isolation
        Sanctum::actingAs($otherStudent);
        $this->getJson("/api/v1/ai/quizzes/{$quizId}")->assertStatus(403);
        $this->deleteJson("/api/v1/ai/quizzes/{$quizId}")->assertStatus(403);
    }

    public function test_ai_notes_summarizer_stores_history_and_isolates_user(): void
    {
        Config::set('services.ai.provider', 'gemini');
        Config::set('services.ai.api_key', 'secret-ai-key');

        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                [
                                    'text' => json_encode([
                                        'title' => 'TCP vs UDP Summary',
                                        'concise_summary' => 'TCP provides reliable ordered streams, while UDP favors low-latency datagrams.',
                                        'important_points' => [
                                            'TCP uses a 3-way handshake and acknowledgements.',
                                            'UDP has no connection setup and minimal header overhead.',
                                        ],
                                        'key_terms' => [
                                            ['term' => '3-Way Handshake', 'definition' => 'SYN, SYN-ACK, ACK sequence to open a TCP connection.'],
                                        ],
                                        'review_questions' => ['When should an application choose UDP over TCP?'],
                                    ]),
                                ],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $student = User::factory()->create();
        $otherStudent = User::factory()->create();
        Sanctum::actingAs($student);

        $res = $this->postJson('/api/v1/ai/summaries/generate', [
            'title' => 'Networking Lecture 4',
            'summary_length' => 'Brief',
            'notes' => 'TCP is a connection-oriented transport protocol using SYN, SYN-ACK, and ACK handshakes with flow control and congestion avoidance. UDP is connectionless and lightweight.',
        ]);

        $res->assertStatus(201)
            ->assertJsonPath('data.title', 'Networking Lecture 4')
            ->assertJsonCount(2, 'data.important_points');

        $summaryId = $res->json('data.id');

        Sanctum::actingAs($otherStudent);
        $this->getJson("/api/v1/ai/summaries/{$summaryId}")->assertStatus(403);
        $this->deleteJson("/api/v1/ai/summaries/{$summaryId}")->assertStatus(403);

        Sanctum::actingAs($student);
        $this->getJson('/api/v1/ai/summaries')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->deleteJson("/api/v1/ai/summaries/{$summaryId}")->assertStatus(200);
        $this->assertDatabaseMissing('ai_note_summaries', ['id' => $summaryId]);
    }
}
