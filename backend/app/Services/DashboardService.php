<?php

namespace App\Services;

use App\Http\Resources\StudySessionResource;
use App\Http\Resources\StudyTaskResource;
use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Support\Carbon;

class DashboardService
{
    /**
     * Build complete real-time dashboard statistics, charts, and lists for the student.
     *
     * @return array<string, mixed>
     */
    public function getDashboardData(User $user): array
    {
        $today = Carbon::today();
        $todayStr = $today->toDateString();
        $weekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
        $weekEnd = $weekStart->copy()->addDays(6);

        $weekStartStr = $weekStart->toDateString();
        $weekEndStr = $weekEnd->toDateString();

        // 1. Subjects with task counts (real DB records)
        $subjects = Subject::query()
            ->ownedBy($user)
            ->withCount([
                'tasks',
                'tasks as completed_tasks_count' => fn ($q) => $q->where('status', 'Completed'),
                'tasks as pending_tasks_count' => fn ($q) => $q->where('status', 'Pending'),
                'tasks as in_progress_tasks_count' => fn ($q) => $q->where('status', 'In Progress'),
            ])
            ->orderBy('subject_name')
            ->get();

        $totalSubjects = $subjects->count();

        // 2. Task summary counts (single aggregate query)
        $taskStats = StudyTask::query()
            ->ownedBy($user)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed")
            ->selectRaw("SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending")
            ->selectRaw("SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress")
            ->selectRaw("SUM(CASE WHEN due_date IS NOT NULL AND DATE(due_date) < ? AND status != 'Completed' THEN 1 ELSE 0 END) as overdue", [$todayStr])
            ->first();

        $totalTasks = (int) ($taskStats->total ?? 0);
        $completedTasks = (int) ($taskStats->completed ?? 0);
        $pendingTasks = (int) ($taskStats->pending ?? 0);
        $inProgressTasks = (int) ($taskStats->in_progress ?? 0);
        $overdueTasks = (int) ($taskStats->overdue ?? 0);

        $overallProgress = $totalTasks > 0
            ? round(($completedTasks / $totalTasks) * 100, 1)
            : 0.0;

        // 3. Weekly study sessions (Mon-Sun)
        $weekSessions = StudySession::query()
            ->ownedBy($user)
            ->betweenDates($weekStartStr, $weekEndStr)
            ->with('subject:id,subject_name,subject_code,color')
            ->orderBy('study_date')
            ->orderBy('start_time')
            ->get();

        // Completed tasks during this week grouped by date for productivity chart
        $completedThisWeekByDate = StudyTask::query()
            ->ownedBy($user)
            ->where('status', 'Completed')
            ->whereDate('updated_at', '>=', $weekStartStr)
            ->whereDate('updated_at', '<=', $weekEndStr)
            ->get(['id', 'updated_at'])
            ->groupBy(fn (StudyTask $task): string => $task->updated_at->toDateString());

        $minutesByDate = [];
        $sessionsCountByDate = [];
        $totalWeekMinutes = 0;

        foreach ($weekSessions as $session) {
            $dateKey = $session->study_date->toDateString();
            $minutes = $session->durationMinutes();
            $totalWeekMinutes += $minutes;
            $minutesByDate[$dateKey] = ($minutesByDate[$dateKey] ?? 0) + $minutes;
            $sessionsCountByDate[$dateKey] = ($sessionsCountByDate[$dateKey] ?? 0) + 1;
        }

        $weeklyStudyHoursChart = [];
        $productivityChart = [];

        for ($i = 0; $i < 7; $i++) {
            $day = $weekStart->copy()->addDays($i);
            $dateKey = $day->toDateString();
            $dayHours = round(($minutesByDate[$dateKey] ?? 0) / 60, 2);
            $dayCompleted = isset($completedThisWeekByDate[$dateKey])
                ? $completedThisWeekByDate[$dateKey]->count()
                : 0;

            $weeklyStudyHoursChart[] = [
                'day' => $day->format('D'),
                'date' => $dateKey,
                'hours' => $dayHours,
                'sessions_count' => $sessionsCountByDate[$dateKey] ?? 0,
            ];

            $productivityChart[] = [
                'day' => $day->format('D'),
                'date' => $dateKey,
                'study_hours' => $dayHours,
                'completed_tasks' => $dayCompleted,
            ];
        }

        $weeklyStudyHours = round($totalWeekMinutes / 60, 2);

        // 4. Task completion chart data
        $taskCompletionChart = [
            ['name' => 'Completed', 'value' => $completedTasks, 'color' => '#10b981'],
            ['name' => 'In Progress', 'value' => $inProgressTasks, 'color' => '#4f46e5'],
            ['name' => 'Pending', 'value' => $pendingTasks, 'color' => '#f59e0b'],
        ];

        // 5. Subject-wise progress chart data
        $subjectProgressChart = $subjects->map(function (Subject $subject): array {
            $total = (int) $subject->tasks_count;
            $completed = (int) $subject->completed_tasks_count;

            return [
                'subject_id' => $subject->id,
                'subject_code' => $subject->subject_code,
                'subject_name' => $subject->subject_name,
                'color' => $subject->color,
                'total_tasks' => $total,
                'completed_tasks' => $completed,
                'pending_tasks' => (int) $subject->pending_tasks_count,
                'in_progress_tasks' => (int) $subject->in_progress_tasks_count,
                'progress_percentage' => $total > 0 ? round(($completed / $total) * 100, 1) : 0.0,
            ];
        })->values()->all();

        // 6. Upcoming deadlines (non-completed tasks with due_date >= today)
        $upcomingDeadlines = StudyTask::query()
            ->ownedBy($user)
            ->where('status', '!=', 'Completed')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '>=', $todayStr)
            ->with('subject:id,subject_name,subject_code,color')
            ->orderBy('due_date', 'asc')
            ->limit(6)
            ->get();

        // 7. Today's timetable
        $todaysTimetable = $weekSessions
            ->filter(fn (StudySession $session): bool => $session->study_date->toDateString() === $todayStr)
            ->values();

        // 8. Recent activities across subjects, tasks, and study sessions
        $recentActivities = $this->buildRecentActivities($user);

        return [
            'summary' => [
                'total_subjects' => $totalSubjects,
                'total_tasks' => $totalTasks,
                'completed_tasks' => $completedTasks,
                'pending_tasks' => $pendingTasks,
                'in_progress_tasks' => $inProgressTasks,
                'overdue_tasks' => $overdueTasks,
                'upcoming_deadlines_count' => $upcomingDeadlines->count(),
                'weekly_study_hours' => $weeklyStudyHours,
                'weekly_study_minutes' => $totalWeekMinutes,
                'overall_progress_percentage' => $overallProgress,
                'week_start' => $weekStartStr,
                'week_end' => $weekEndStr,
            ],
            'charts' => [
                'weekly_study_hours' => $weeklyStudyHoursChart,
                'task_completion' => $taskCompletionChart,
                'subject_progress' => $subjectProgressChart,
                'productivity' => $productivityChart,
            ],
            'upcoming_deadlines' => StudyTaskResource::collection($upcomingDeadlines)->resolve(),
            'todays_timetable' => StudySessionResource::collection($todaysTimetable)->resolve(),
            'recent_activities' => $recentActivities,
        ];
    }

    /**
     * Collect latest real activities from subjects, tasks, and study sessions.
     *
     * @return list<array<string, mixed>>
     */
    private function buildRecentActivities(User $user): array
    {
        $activities = collect();

        Subject::query()
            ->ownedBy($user)
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->each(function (Subject $subject) use ($activities): void {
                $isNew = $subject->created_at?->equalTo($subject->updated_at) ?? true;
                $activities->push([
                    'id' => "subject-{$subject->id}",
                    'type' => 'subject',
                    'action' => $isNew ? 'Added subject' : 'Updated subject',
                    'title' => "{$subject->subject_code}: {$subject->subject_name}",
                    'meta' => $subject->color,
                    'timestamp' => $subject->updated_at?->toIso8601String(),
                ]);
            });

        StudyTask::query()
            ->ownedBy($user)
            ->with('subject:id,subject_code')
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->each(function (StudyTask $task) use ($activities): void {
                $action = match (true) {
                    $task->status === 'Completed' => 'Completed task',
                    $task->created_at?->equalTo($task->updated_at) ?? true => 'Created task',
                    default => 'Updated task',
                };
                $activities->push([
                    'id' => "task-{$task->id}",
                    'type' => 'task',
                    'action' => $action,
                    'title' => $task->title,
                    'meta' => $task->subject?->subject_code ?? $task->status,
                    'timestamp' => $task->updated_at?->toIso8601String(),
                ]);
            });

        StudySession::query()
            ->ownedBy($user)
            ->with('subject:id,subject_code')
            ->latest('updated_at')
            ->limit(5)
            ->get()
            ->each(function (StudySession $session) use ($activities): void {
                $start = substr((string) $session->start_time, 0, 5);
                $end = substr((string) $session->end_time, 0, 5);
                $activities->push([
                    'id' => "session-{$session->id}",
                    'type' => 'session',
                    'action' => 'Scheduled study session',
                    'title' => $session->topic,
                    'meta' => "{$session->study_date->toDateString()} ({$start}-{$end})",
                    'timestamp' => $session->updated_at?->toIso8601String(),
                ]);
            });

        return $activities
            ->sortByDesc('timestamp')
            ->take(8)
            ->values()
            ->all();
    }
}
