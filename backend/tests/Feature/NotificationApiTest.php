<?php

namespace Tests\Feature;

use App\Models\StudyNotification;
use App\Models\StudyPlan;
use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_notifications(): void
    {
        $this->getJson('/api/v1/notifications')->assertStatus(401);
        $this->patchJson('/api/v1/notifications/read-all')->assertStatus(401);
    }

    public function test_generates_all_five_notification_types_without_duplicates(): void
    {
        $now = Carbon::today()->setTime(9, 0);
        Carbon::setTestNow($now);

        try {
            $student = User::factory()->create();
            $subject = Subject::create([
                'user_id' => $student->id,
                'subject_name' => 'Algorithms',
                'subject_code' => 'CS201',
                'color' => '#4f46e5',
            ]);

            // 1. Upcoming task deadline (tomorrow)
            StudyTask::create([
                'user_id' => $student->id,
                'subject_id' => $subject->id,
                'title' => 'Graph Lab',
                'priority' => 'High',
                'status' => 'Pending',
                'due_date' => $now->copy()->addDay()->toDateString(),
            ]);

            // 2. Overdue task (yesterday)
            StudyTask::create([
                'user_id' => $student->id,
                'subject_id' => $subject->id,
                'title' => 'Tree Worksheet',
                'priority' => 'Medium',
                'status' => 'Pending',
                'due_date' => $now->copy()->subDay()->toDateString(),
            ]);

            // 3. Upcoming study session (within next 2 hours: 10:00-11:00)
            StudySession::create([
                'user_id' => $student->id,
                'subject_id' => $subject->id,
                'study_date' => $now->toDateString(),
                'start_time' => '10:00:00',
                'end_time' => '11:00:00',
                'topic' => 'Dijkstra Shortest Path',
            ]);

            // 5. Upcoming exam (in 3 days) -> plus #4 daily study reminder triggers automatically
            StudyPlan::create([
                'user_id' => $student->id,
                'subject_id' => $subject->id,
                'subject_name' => 'Algorithms',
                'start_date' => $now->toDateString(),
                'exam_date' => $now->copy()->addDays(3)->toDateString(),
                'available_hours_per_day' => 3,
                'topics' => ['Graphs'],
                'preparation_level' => 'Intermediate',
                'preferred_session_duration' => 45,
                'plan_title' => 'Algorithms Exam Prep',
                'plan_data' => ['topic_distribution' => [], 'daily_schedules' => [], 'final_revision_schedule' => []],
            ]);

            // Run via Artisan command (same command used by Laravel Scheduler)
            $this->artisan('study:generate-notifications')->assertExitCode(0);

            // Run a second time to verify duplicate prevention
            $secondRunCreated = app(NotificationService::class)->generateForUser($student, $now);
            $this->assertSame(0, $secondRunCreated);

            Sanctum::actingAs($student);

            $response = $this->getJson('/api/v1/notifications');

            $response->assertStatus(200)
                ->assertJsonPath('meta.unread_count', 5)
                ->assertJsonCount(5, 'data');

            $types = collect($response->json('data'))->pluck('type')->all();
            foreach (StudyNotification::TYPES as $expectedType) {
                $this->assertContains($expectedType, $types);
            }
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_mark_read_mark_all_read_delete_and_user_isolation(): void
    {
        $studentA = User::factory()->create();
        $studentB = User::factory()->create();

        $notifA1 = StudyNotification::create([
            'user_id' => $studentA->id,
            'type' => StudyNotification::TYPE_DAILY_STUDY_REMINDER,
            'title' => 'Reminder 1',
            'message' => 'Study today.',
            'reminder_date' => Carbon::today()->toDateString(),
            'dedup_key' => "test:{$studentA->id}:1",
            'is_read' => false,
        ]);
        $notifA2 = StudyNotification::create([
            'user_id' => $studentA->id,
            'type' => StudyNotification::TYPE_OVERDUE_TASK,
            'title' => 'Overdue 2',
            'message' => 'Finish homework.',
            'reminder_date' => Carbon::today()->toDateString(),
            'dedup_key' => "test:{$studentA->id}:2",
            'is_read' => false,
        ]);
        $notifB = StudyNotification::create([
            'user_id' => $studentB->id,
            'type' => StudyNotification::TYPE_DAILY_STUDY_REMINDER,
            'title' => 'Student B Private',
            'message' => 'Private.',
            'reminder_date' => Carbon::today()->toDateString(),
            'dedup_key' => "test:{$studentB->id}:1",
            'is_read' => false,
        ]);

        // Student B cannot mark read or delete Student A's notification
        Sanctum::actingAs($studentB);
        $this->patchJson("/api/v1/notifications/{$notifA1->id}/read")->assertStatus(403);
        $this->deleteJson("/api/v1/notifications/{$notifA1->id}")->assertStatus(403);

        // Student A marks one as read
        Sanctum::actingAs($studentA);
        $this->patchJson("/api/v1/notifications/{$notifA1->id}/read")
            ->assertStatus(200)
            ->assertJsonPath('data.is_read', true);

        // Unread filter returns only notifA2
        $this->getJson('/api/v1/notifications?unread_only=1')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $notifA2->id)
            ->assertJsonPath('meta.unread_count', 1);

        // Mark all read affects Student A only
        $this->patchJson('/api/v1/notifications/read-all')
            ->assertStatus(200)
            ->assertJsonPath('data.updated_count', 1);

        $this->assertFalse($notifB->fresh()->is_read);

        // Delete notification
        $this->deleteJson("/api/v1/notifications/{$notifA1->id}")
            ->assertStatus(200);
        $this->assertDatabaseMissing('notifications', ['id' => $notifA1->id]);
    }
}
