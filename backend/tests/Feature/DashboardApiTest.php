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

class DashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_user_cannot_access_dashboard(): void
    {
        $this->getJson('/api/v1/dashboard')->assertStatus(401);
    }

    public function test_new_student_gets_zeroed_dashboard_metrics(): void
    {
        $student = User::factory()->create();
        Sanctum::actingAs($student);

        $response = $this->getJson('/api/v1/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'summary' => [
                        'total_subjects' => 0,
                        'total_tasks' => 0,
                        'completed_tasks' => 0,
                        'pending_tasks' => 0,
                        'in_progress_tasks' => 0,
                        'overdue_tasks' => 0,
                        'weekly_study_hours' => 0,
                        'overall_progress_percentage' => 0,
                    ],
                    'upcoming_deadlines' => [],
                    'todays_timetable' => [],
                    'recent_activities' => [],
                ],
            ])
            ->assertJsonCount(7, 'data.charts.weekly_study_hours')
            ->assertJsonCount(3, 'data.charts.task_completion')
            ->assertJsonCount(0, 'data.charts.subject_progress')
            ->assertJsonCount(7, 'data.charts.productivity');
    }

    public function test_dashboard_calculates_real_metrics_charts_and_isolates_user_data(): void
    {
        $student = User::factory()->create();
        $otherStudent = User::factory()->create();

        $cs = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Computer Science',
            'subject_code' => 'CS101',
            'color' => '#4f46e5',
        ]);
        $math = Subject::create([
            'user_id' => $student->id,
            'subject_name' => 'Calculus',
            'subject_code' => 'MATH201',
            'color' => '#059669',
        ]);

        // Other student's subject/tasks/sessions must NEVER appear
        $otherSubject = Subject::create([
            'user_id' => $otherStudent->id,
            'subject_name' => 'Hidden Course',
            'subject_code' => 'HID999',
            'color' => '#e11d48',
        ]);
        StudyTask::create([
            'user_id' => $otherStudent->id,
            'subject_id' => $otherSubject->id,
            'title' => 'Other Student Task',
            'priority' => 'High',
            'status' => 'Pending',
            'due_date' => Carbon::tomorrow()->toDateString(),
        ]);

        // 4 tasks for authenticated student: 2 completed, 1 in progress, 1 pending
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'title' => 'Binary Trees',
            'priority' => 'High',
            'status' => 'Completed',
            'due_date' => Carbon::today()->toDateString(),
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'title' => 'Hash Maps',
            'priority' => 'Medium',
            'status' => 'Completed',
            'due_date' => Carbon::today()->toDateString(),
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'title' => 'Limits Practice',
            'priority' => 'High',
            'status' => 'In Progress',
            'due_date' => Carbon::tomorrow()->toDateString(),
        ]);
        StudyTask::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'title' => 'Derivatives Quiz',
            'priority' => 'Low',
            'status' => 'Pending',
            'due_date' => Carbon::today()->addDays(3)->toDateString(),
        ]);

        $today = Carbon::today();
        $weekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
        $anotherDayInWeek = $today->isSameDay($weekStart)
            ? $weekStart->copy()->addDay()
            : $weekStart;

        // 90 mins today + 90 mins another day this week = 180 mins = 3 hours
        StudySession::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'study_date' => $today->toDateString(),
            'start_time' => '09:00:00',
            'end_time' => '10:30:00',
            'topic' => 'Trees Revision',
        ]);
        StudySession::create([
            'user_id' => $student->id,
            'subject_id' => $math->id,
            'study_date' => $anotherDayInWeek->toDateString(),
            'start_time' => '14:00:00',
            'end_time' => '15:30:00',
            'topic' => 'Integrals',
        ]);
        // Session next week should NOT be counted in this week's hours
        StudySession::create([
            'user_id' => $student->id,
            'subject_id' => $cs->id,
            'study_date' => $weekStart->copy()->addDays(8)->toDateString(),
            'start_time' => '10:00:00',
            'end_time' => '12:00:00',
            'topic' => 'Next Week Topic',
        ]);

        Sanctum::actingAs($student);

        $response = $this->getJson('/api/v1/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'summary' => [
                        'total_subjects' => 2,
                        'total_tasks' => 4,
                        'completed_tasks' => 2,
                        'pending_tasks' => 1,
                        'in_progress_tasks' => 1,
                        'overdue_tasks' => 0,
                        'upcoming_deadlines_count' => 2,
                        'weekly_study_hours' => 3,
                        'weekly_study_minutes' => 180,
                        'overall_progress_percentage' => 50,
                    ],
                ],
            ])
            ->assertJsonCount(2, 'data.upcoming_deadlines')
            ->assertJsonCount(1, 'data.todays_timetable')
            ->assertJsonPath('data.todays_timetable.0.topic', 'Trees Revision');

        // Verify subject-wise progress percentages (CS101 = 100%, MATH201 = 0%)
        $subjectProgress = collect($response->json('data.charts.subject_progress'))
            ->keyBy('subject_code');

        $this->assertEquals(100.0, $subjectProgress['CS101']['progress_percentage']);
        $this->assertEquals(0.0, $subjectProgress['MATH201']['progress_percentage']);

        // Verify today's productivity point shows 1.5h and 2 completed tasks
        $productivityByDate = collect($response->json('data.charts.productivity'))
            ->keyBy('date');
        $todayPoint = $productivityByDate[$today->toDateString()];
        $this->assertEquals(1.5, $todayPoint['study_hours']);
        $this->assertEquals(2, $todayPoint['completed_tasks']);
    }
}
