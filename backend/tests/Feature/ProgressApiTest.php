<?php

namespace Tests\Feature;

use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProgressApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_progress_api(): void
    {
        $this->getJson('/api/v1/progress')->assertStatus(401);
    }

    public function test_new_student_gets_zeroed_progress_statistics(): void
    {
        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $response = $this->getJson('/api/v1/progress');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'overview' => [
                        'total_subjects' => 0,
                        'total_tasks' => 0,
                        'total_completed_tasks' => 0,
                        'pending_tasks' => 0,
                        'in_progress_tasks' => 0,
                        'task_completion_percentage' => 0,
                        'total_study_hours' => 0,
                        'total_study_minutes' => 0,
                        'total_sessions' => 0,
                        'weekly_study_hours' => 0,
                    ],
                    'monthly_summary' => [
                        'study_hours' => 0,
                        'sessions_count' => 0,
                        'completed_tasks' => 0,
                        'active_study_days' => 0,
                    ],
                    'subject_progress' => [],
                    'study_history' => [],
                ],
            ])
            ->assertJsonCount(7, 'data.weekly_productivity')
            ->assertJsonCount(Carbon::today()->daysInMonth, 'data.monthly_productivity');
    }

    public function test_progress_statistics_calculate_actual_hours_completion_and_isolate_user(): void
    {
        $student = User::factory()->create();
        $otherStudent = User::factory()->create();

        $cs = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Algorithms',
            'subject_code' => 'CS201',
            'color' => '#4f46e5',
        ]);
        $math = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Statistics',
            'subject_code' => 'STAT101',
            'color' => '#059669',
        ]);

        // Other student's records must never leak
        $otherSubject = Subject::create([
            'user_id' => $otherStudent->id,
            'subject_name' => 'Private Subject',
            'subject_code' => 'PRIV99',
            'color' => '#e11d48',
        ]);
        StudySession::create([
            'user_id' => $otherStudent->id,
            'subject_id' => $otherSubject->id,
            'study_date' => Carbon::today()->toDateString(),
            'start_time' => '08:00:00',
            'end_time' => '12:00:00',
            'topic' => 'Other Student Session',
        ]);

        // 4 tasks: 3 completed, 1 pending => 75%
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'title' => 'Graphs',
            'priority' => 'High',
            'status' => 'Completed',
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'title' => 'Trees',
            'priority' => 'Medium',
            'status' => 'Completed',
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'title' => 'Bayes Theorem',
            'priority' => 'High',
            'status' => 'Completed',
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'title' => 'Hypothesis Testing',
            'priority' => 'Low',
            'status' => 'Pending',
        ]);

        $today = Carbon::today();
        $lastMonth = $today->copy()->subMonthNoOverflow();

        // 2h today (counts toward total, weekly, and monthly) + 1.5h last month (counts toward total only)
        StudySession::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'study_date' => $today->toDateString(),
            'start_time' => '09:00:00',
            'end_time' => '11:00:00',
            'topic' => 'DP Practice',
        ]);
        StudySession::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'study_date' => $lastMonth->toDateString(),
            'start_time' => '14:00:00',
            'end_time' => '15:30:00',
            'topic' => 'Distributions Review',
        ]);

        Sanctum::actingAs($student);

        $response = $this->getJson('/api/v1/progress');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'overview' => [
                        'total_subjects' => 2,
                        'total_tasks' => 4,
                        'total_completed_tasks' => 3,
                        'pending_tasks' => 1,
                        'in_progress_tasks' => 0,
                        'task_completion_percentage' => 75,
                        'total_study_hours' => 3.5,
                        'total_study_minutes' => 210,
                        'total_sessions' => 2,
                        'weekly_study_hours' => 2,
                    ],
                    'monthly_summary' => [
                        'study_hours' => 2,
                        'sessions_count' => 1,
                        'completed_tasks' => 3,
                        'active_study_days' => 1,
                    ],
                ],
            ])
            ->assertJsonCount(2, 'data.study_history');

        $subjectProgress = collect($response->json('data.subject_progress'))
            ->keyBy('subject_code');

        $this->assertEquals(100.0, $subjectProgress['CS201']['completion_percentage']);
        $this->assertEquals(2.0, $subjectProgress['CS201']['study_hours']);
        $this->assertEquals(50.0, $subjectProgress['STAT101']['completion_percentage']);
        $this->assertEquals(1.5, $subjectProgress['STAT101']['study_hours']);

        // Study history filtered by subject_id
        $this->getJson("/api/v1/progress?subject_id={$cs->id}")
            ->assertStatus(200)
            ->assertJsonCount(1, 'data.study_history')
            ->assertJsonPath('data.study_history.0.topic', 'DP Practice');
    }
}
