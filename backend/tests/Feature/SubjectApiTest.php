<?php

namespace Tests\Feature;

use App\Models\Subject;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SubjectApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_subjects(): void
    {
        $this->getJson('/api/v1/subjects')->assertStatus(401);
        $this->postJson('/api/v1/subjects', [])->assertStatus(401);
    }

    public function test_student_can_create_list_search_update_and_delete_subjects(): void
    {
        $student = User::factory()->create();
        Sanctum::actingAs($student);

        // Create
        $createResponse = $this->postJson('/api/v1/subjects', [
            'user_id' => 9999,
            'subject_name' => 'Data Structures & Algorithms',
            'subject_code' => ' cs201 ',
            'description' => 'Trees, graphs, and dynamic programming.',
            'color' => '#4f46e5',
        ]);

        $createResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Subject created successfully.',
                'data' => [
                    'user_id' => $student->id,
                    'subject_name' => 'Data Structures & Algorithms',
                    'subject_code' => 'CS201',
                    'color' => '#4f46e5',
                    'tasks_count' => 0,
                ],
            ]);

        $subjectId = $createResponse->json('data.id');

        // Second subject for search test
        $this->postJson('/api/v1/subjects', [
            'subject_name' => 'Operating Systems',
            'subject_code' => 'CS301',
            'description' => 'Processes, memory management, and file systems.',
            'color' => '#059669',
        ])->assertStatus(201);

        // List all
        $this->getJson('/api/v1/subjects')
            ->assertStatus(200)
            ->assertJsonCount(2, 'data');

        // Search by code/name
        $this->getJson('/api/v1/subjects?search=CS301')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.subject_name', 'Operating Systems');

        // Update
        $this->putJson("/api/v1/subjects/{$subjectId}", [
            'subject_name' => 'Algorithms II',
            'subject_code' => 'CS202',
            'description' => 'Updated syllabus.',
            'color' => '#0284c7',
        ])
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'subject_name' => 'Algorithms II',
                    'subject_code' => 'CS202',
                    'color' => '#0284c7',
                ],
            ]);

        // Delete
        $this->deleteJson("/api/v1/subjects/{$subjectId}")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Subject deleted successfully.',
            ]);

        $this->assertDatabaseMissing('subjects', ['id' => $subjectId]);
    }

    public function test_subject_validation_and_per_user_unique_subject_code(): void
    {
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();

        Sanctum::actingAs($studentA);

        $this->postJson('/api/v1/subjects', [
            'subject_name' => '',
            'subject_code' => '',
            'color' => 'not-a-hex',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['subject_name', 'subject_code', 'color']);

        $this->postJson('/api/v1/subjects', [
            'subject_name' => 'Linear Algebra',
            'subject_code' => 'MATH101',
        ])->assertStatus(201);

        // Same student cannot reuse MATH101
        $this->postJson('/api/v1/subjects', [
            'subject_name' => 'Duplicate Code',
            'subject_code' => 'math101',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['subject_code']);

        // Different student CAN create MATH101
        Sanctum::actingAs($studentB);
        $this->postJson('/api/v1/subjects', [
            'subject_name' => 'Linear Algebra',
            'subject_code' => 'MATH101',
        ])->assertStatus(201);
    }

    public function test_show_subject_returns_subject_wise_tasks(): void
    {
        $student = User::factory()->create();
        $subject = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Database Systems',
            'subject_code' => 'CS401',
            'color' => '#7c3aed',
        ]);

        Task::create([
            'user_id' => $student->id,
            'subject_id' => $subject->id,
            'title' => 'Review B-Tree indexing',
            'status' => 'Pending',
            'priority' => 'High',
        ]);

        Sanctum::actingAs($student);

        $this->getJson("/api/v1/subjects/{$subject->id}")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $subject->id,
                    'subject_code' => 'CS401',
                    'tasks_count' => 1,
                ],
            ])
            ->assertJsonPath('data.tasks.0.title', 'Review B-Tree indexing');
    }

    public function test_student_cannot_access_modify_or_delete_another_students_subject(): void
    {
        $owner = User::factory()->create();
        $otherStudent = User::factory()->create();

        $subject = Subject::create([
            'user_id' => $owner->id,
            'subject_name' => 'Private Course',
            'subject_code' => 'PRIV101',
            'color' => '#4f46e5',
        ]);

        Sanctum::actingAs($otherStudent);

        $this->getJson("/api/v1/subjects/{$subject->id}")->assertStatus(403);
        $this->putJson("/api/v1/subjects/{$subject->id}", [
            'subject_name' => 'Hacked',
            'subject_code' => 'HACK101',
        ])->assertStatus(403);
        $this->deleteJson("/api/v1/subjects/{$subject->id}")->assertStatus(403);

        // Listing only shows own subjects
        $this->getJson('/api/v1/subjects')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        $this->assertDatabaseHas('subjects', [
            'id' => $subject->id,
            'subject_name' => 'Private Course',
        ]);
    }
}
