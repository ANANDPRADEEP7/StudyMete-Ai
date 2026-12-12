<?php

namespace Tests\Feature;

use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudyTaskApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_tasks(): void
    {
        $this->getJson('/api/v1/tasks')->assertStatus(401);
        $this->postJson('/api/v1/tasks', [])->assertStatus(401);
    }

    public function test_student_can_crud_study_tasks_and_update_status(): void
    {
        $student = User::factory()->create();
        $subject = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Algorithms',
            'subject_code' => 'CS201',
            'color' => '#4f46e5',
        ]);

        Sanctum::actingAs($student);

        // Create
        $createResponse = $this->postJson('/api/v1/tasks', [
            'user_id' => 9999,
            'subject_id' => $subject->id,
            'title' => 'Solve Dynamic Programming Sheet',
            'description' => 'Complete 10 knapsack problems.',
            'start_date' => '2026-12-10',
            'due_date' => '2026-12-15',
            'priority' => 'High',
            'status' => 'Pending',
        ]);

        $createResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Task created successfully.',
                'data' => [
                    'user_id' => $student->id,
                    'subject_id' => $subject->id,
                    'title' => 'Solve Dynamic Programming Sheet',
                    'start_date' => '2026-12-10',
                    'due_date' => '2026-12-15',
                    'priority' => 'High',
                    'status' => 'Pending',
                    'subject' => [
                        'id' => $subject->id,
                        'subject_code' => 'CS201',
                    ],
                ],
            ]);

        $taskId = $createResponse->json('data.id');

        // Read single
        $this->getJson("/api/v1/tasks/{$taskId}")
            ->assertStatus(200)
            ->assertJsonPath('data.title', 'Solve Dynamic Programming Sheet');

        // Quick status update
        $this->patchJson("/api/v1/tasks/{$taskId}/status", [
            'status' => 'In Progress',
        ])
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'In Progress');

        // Full update
        $this->putJson("/api/v1/tasks/{$taskId}", [
            'subject_id' => $subject->id,
            'title' => 'Solve DP & Graph Sheet',
            'description' => 'Added BFS/DFS problems.',
            'start_date' => '2026-12-10',
            'due_date' => '2026-12-20',
            'priority' => 'Medium',
            'status' => 'Completed',
        ])
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'title' => 'Solve DP & Graph Sheet',
                    'priority' => 'Medium',
                    'status' => 'Completed',
                    'is_overdue' => false,
                ],
            ]);

        // Delete
        $this->deleteJson("/api/v1/tasks/{$taskId}")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Task deleted successfully.',
            ]);

        $this->assertDatabaseMissing('tasks', ['id' => $taskId]);
    }

    public function test_task_filtering_searching_and_summary_counts(): void
    {
        $student = User::factory()->create();
        $math = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Calculus',
            'subject_code' => 'MATH101',
            'color' => '#059669',
        ]);
        $cs = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Databases',
            'subject_code' => 'CS301',
            'color' => '#4f46e5',
        ]);

        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'title' => 'Integration Homework',
            'priority' => 'High',
            'status' => 'Pending',
            'due_date' => Carbon::yesterday()->toDateString(),
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'title' => 'SQL Indexing Lab',
            'priority' => 'Medium',
            'status' => 'In Progress',
            'due_date' => Carbon::today()->toDateString(),
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'title' => 'ER Diagram Notes',
            'priority' => 'Low',
            'status' => 'Completed',
            'due_date' => Carbon::tomorrow()->toDateString(),
        ]);

        Sanctum::actingAs($student);

        // Summary + full list
        $this->getJson('/api/v1/tasks')
            ->assertStatus(200)
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.summary', [
                'total' => 3,
                'pending' => 1,
                'in_progress' => 1,
                'completed' => 1,
                'overdue' => 1,
            ]);

        // Filter by subject_id
        $this->getJson("/api/v1/tasks?subject_id={$math->id}")
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Integration Homework');

        // Filter by priority and status
        $this->getJson('/api/v1/tasks?priority=Medium&status=In+Progress')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'SQL Indexing Lab');

        // Filter by overdue
        $this->getJson('/api/v1/tasks?due=overdue')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.is_overdue', true);

        // Search
        $this->getJson('/api/v1/tasks?search=Indexing')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'SQL Indexing Lab');
    }

    public function test_task_validation_enforces_enums_dates_and_subject_ownership(): void
    {
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();

        $subjectB = Subject::create([
            'user_id' => $studentB->id,
            'subject_name' => 'Other Subject',
            'subject_code' => 'OTH101',
            'color' => '#4f46e5',
        ]);

        Sanctum::actingAs($studentA);

        $this->postJson('/api/v1/tasks', [
            'subject_id' => $subjectB->id,
            'title' => 'A',
            'start_date' => '2026-12-20',
            'due_date' => '2026-12-10',
            'priority' => 'Urgent',
            'status' => 'Unknown',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['subject_id', 'title', 'due_date', 'priority', 'status']);
    }

    public function test_student_cannot_access_modify_or_delete_another_students_task(): void
    {
        $owner = User::factory()->create();
        $otherStudent = User::factory()->create();

        $subject = Subject::create([
            'user_id' => $owner->id,
            'subject_name' => 'Private Subject',
            'subject_code' => 'PRIV101',
            'color' => '#4f46e5',
        ]);

        $task = StudyTask::create([
            'user_id' => $owner->id,
            'subject_id' => $subject->id,
            'title' => 'Private Task',
            'priority' => 'High',
            'status' => 'Pending',
        ]);

        Sanctum::actingAs($otherStudent);

        $this->getJson("/api/v1/tasks/{$task->id}")->assertStatus(403);
        $this->patchJson("/api/v1/tasks/{$task->id}/status", ['status' => 'Completed'])->assertStatus(403);
        $this->putJson("/api/v1/tasks/{$task->id}", [
            'subject_id' => $subject->id,
            'title' => 'Hacked',
            'priority' => 'Low',
            'status' => 'Completed',
        ])->assertStatus(403);
        $this->deleteJson("/api/v1/tasks/{$task->id}")->assertStatus(403);

        $this->getJson('/api/v1/tasks')
            ->assertStatus(200)
            ->assertJsonCount(0, 'data');

        $this->assertDatabaseHas('tasks', [
            'id' => $task->id,
            'title' => 'Private Task',
        ]);
    }
}
