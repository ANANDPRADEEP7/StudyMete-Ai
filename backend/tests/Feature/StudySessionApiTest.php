<?php

namespace Tests\Feature;

use App\Models\StudySession;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class StudySessionApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_study_sessions(): void
    {
        $this->getJson('/api/v1/study-sessions')->assertStatus(401);
        $this->postJson('/api/v1/study-sessions', [])->assertStatus(401);
    }

    public function test_student_can_crud_study_sessions_and_filter_week_or_today(): void
    {
        $student = User::factory()->create();
        $subject = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Linear Algebra',
            'subject_code' => 'MATH201',
            'color' => '#4f46e5',
        ]);

        Sanctum::actingAs($student);

        $today = Carbon::today()->toDateString();
        $monday = Carbon::today()->startOfWeek(Carbon::MONDAY)->toDateString();

        // Create session today
        $createResponse = $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $subject->id,
            'study_date' => $today,
            'start_time' => '09:00',
            'end_time' => '10:30',
            'topic' => 'Eigenvalues and Eigenvectors',
            'notes' => 'Chapter 5 practice problems.',
        ]);

        $createResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Study session scheduled successfully.',
                'data' => [
                    'user_id' => $student->id,
                    'subject_id' => $subject->id,
                    'study_date' => $today,
                    'start_time' => '09:00',
                    'end_time' => '10:30',
                    'duration_minutes' => 90,
                    'topic' => 'Eigenvalues and Eigenvectors',
                ],
            ]);

        $sessionId = $createResponse->json('data.id');

        // Week listing
        $this->getJson("/api/v1/study-sessions?week_start={$monday}")
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // Today's schedule
        $this->getJson('/api/v1/study-sessions/today')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.topic', 'Eigenvalues and Eigenvectors');

        // Update session (same slot resize allowed)
        $this->putJson("/api/v1/study-sessions/{$sessionId}", [
            'subject_id' => $subject->id,
            'study_date' => $today,
            'start_time' => '09:00',
            'end_time' => '11:00',
            'topic' => 'Eigenvalues Deep Dive',
            'notes' => 'Extended to 2 hours.',
        ])
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'end_time' => '11:00',
                    'duration_minutes' => 120,
                    'topic' => 'Eigenvalues Deep Dive',
                ],
            ]);

        // Delete session
        $this->deleteJson("/api/v1/study-sessions/{$sessionId}")
            ->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Study session deleted successfully.',
            ]);

        $this->assertDatabaseMissing('study_sessions', ['id' => $sessionId]);
    }

    public function test_invalid_time_ranges_and_overlapping_sessions_are_rejected(): void
    {
        $student = User::factory()->create();
        $subject = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Operating Systems',
            'subject_code' => 'CS301',
            'color' => '#059669',
        ]);

        Sanctum::actingAs($student);

        // Invalid time range (end <= start)
        $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $subject->id,
            'study_date' => '2026-12-14',
            'start_time' => '14:00',
            'end_time' => '13:00',
            'topic' => 'Invalid Range',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['end_time']);

        // Create base session 09:00 - 10:30
        $base = $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $subject->id,
            'study_date' => '2026-12-14',
            'start_time' => '09:00',
            'end_time' => '10:30',
            'topic' => 'Process Scheduling',
        ])->assertStatus(201);

        // Overlapping session 10:00 - 11:00 should fail
        $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $subject->id,
            'study_date' => '2026-12-14',
            'start_time' => '10:00',
            'end_time' => '11:00',
            'topic' => 'Memory Paging',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);

        // Enclosing overlap 08:30 - 11:00 should fail
        $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $subject->id,
            'study_date' => '2026-12-14',
            'start_time' => '08:30',
            'end_time' => '11:00',
            'topic' => 'Full Morning Block',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);

        // Back-to-back 10:30 - 12:00 MUST succeed (no overlap)
        $second = $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $subject->id,
            'study_date' => '2026-12-14',
            'start_time' => '10:30',
            'end_time' => '12:00',
            'topic' => 'Deadlocks',
        ])->assertStatus(201);

        // Updating second session to overlap base session MUST fail
        $secondId = $second->json('data.id');
        $this->putJson("/api/v1/study-sessions/{$secondId}", [
            'subject_id' => $subject->id,
            'study_date' => '2026-12-14',
            'start_time' => '10:00',
            'end_time' => '12:00',
            'topic' => 'Deadlocks Overlap',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);

        $this->assertDatabaseHas('study_sessions', ['id' => $base->json('data.id')]);
    }

    public function test_student_cannot_access_modify_delete_or_use_another_students_subject_or_session(): void
    {
        $owner = User::factory()->create();
        $otherStudent = User::factory()->create();

        $ownerSubject = Subject::create([
            'user_id' => $owner->id,
            'subject_name' => 'Owner Course',
            'subject_code' => 'OWN101',
            'color' => '#4f46e5',
        ]);

        $ownerSession = StudySession::create([
            'user_id' => $owner->id,
            'subject_id' => $ownerSubject->id,
            'study_date' => '2026-12-14',
            'start_time' => '09:00:00',
            'end_time' => '10:00:00',
            'topic' => 'Private Study',
        ]);

        Sanctum::actingAs($otherStudent);

        $this->getJson("/api/v1/study-sessions/{$ownerSession->id}")->assertStatus(403);
        $this->putJson("/api/v1/study-sessions/{$ownerSession->id}", [
            'subject_id' => $ownerSubject->id,
            'study_date' => '2026-12-14',
            'start_time' => '09:00',
            'end_time' => '10:00',
            'topic' => 'Hacked',
        ])->assertStatus(403);
        $this->deleteJson("/api/v1/study-sessions/{$ownerSession->id}")->assertStatus(403);

        // Cannot schedule using another student's subject
        $this->postJson('/api/v1/study-sessions', [
            'subject_id' => $ownerSubject->id,
            'study_date' => '2026-12-14',
            'start_time' => '09:00',
            'end_time' => '10:00',
            'topic' => 'Cross Account Attempt',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['subject_id']);
    }
}
