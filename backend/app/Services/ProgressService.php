<?php

namespace App\Services;

use App\Http\Resources\StudySessionResource;
use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\User;
use Illuminate\Support\Carbon;

class ProgressService
{
    /**
     * Compute comprehensive academic progress statistics strictly for the given user.
     *
     * @return array<string, mixed>
     */
    public function getProgressData(User $user, ?int $historySubjectId = null): array
    {
        $today = Carbon::today();
        $weekStart = $today->copy()->startOfWeek(Carbon::MONDAY);
        $weekEnd = $weekStart->copy()->addDays(6);
        $monthStart = $today->copy()->startOfMonth();
        $monthEnd = $today->copy()->endOfMonth();

        $weekStartStr = $weekStart->toDateString();
        $weekEndStr = $weekEnd->toDateString();
        $monthStartStr = $monthStart->toDateString();
        $monthEndStr = $monthEnd->toDateString();

        // 1. Task totals
        $taskStats = StudyTask::query()
            ->ownedBy($user)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed")
            ->selectRaw("SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending")
            ->selectRaw("SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress")
            ->first();

        $totalTasks = (int) ($taskStats->total ?? 0);
        $completedTasks = (int) ($taskStats->completed ?? 0);
        $pendingTasks = (int) ($taskStats->pending ?? 0);
        $inProgressTasks = (int) ($taskStats->in_progress ?? 0);
        $completionPercentage = $totalTasks > 0
            ? round(($completedTasks / $totalTasks) * 100, 1)
            : 0.0;

        // 2. All study sessions for accurate cumulative, weekly, monthly, and per-subject hours
        $allSessions = StudySession::query()
            ->ownedBy($user)
            ->with('subject:id,subject_name,subject_code,color')
            ->orderBy('study_date', 'desc')
            ->orderBy('start_time', 'desc')
            ->get();

        $totalMinutes = 0;
        $weeklyMinutes = 0;
        $monthlyMinutes = 0;
        $monthlySessionCount = 0;
        $monthlyActiveDates = [];

        $minutesByDate = [];
        $sessionsCountByDate = [];
        $minutesBySubject = [];
        $sessionsCountBySubject = [];

        foreach ($allSessions as $session) {
            $minutes = $session->durationMinutes();
            $dateKey = $session->study_date->toDateString();
            $subjId = (int) $session->subject_id;

            $totalMinutes += $minutes;
            $minutesByDate[$dateKey] = ($minutesByDate[$dateKey] ?? 0) + $minutes;
            $sessionsCountByDate[$dateKey] = ($sessionsCountByDate[$dateKey] ?? 0) + 1;
            $minutesBySubject[$subjId] = ($minutesBySubject[$subjId] ?? 0) + $minutes;
            $sessionsCountBySubject[$subjId] = ($sessionsCountBySubject[$subjId] ?? 0) + 1;

            if ($dateKey >= $weekStartStr && $dateKey <= $weekEndStr) {
                $weeklyMinutes += $minutes;
            }

            if ($dateKey >= $monthStartStr && $dateKey <= $monthEndStr) {
                $monthlyMinutes += $minutes;
                $monthlySessionCount++;
                $monthlyActiveDates[$dateKey] = true;
            }
        }

        // 3. Completed tasks grouped by updated_at date for weekly/monthly productivity
        $completedTasksByDate = StudyTask::query()
            ->ownedBy($user)
            ->where('status', 'Completed')
            ->whereDate('updated_at', '>=', min($weekStartStr, $monthStartStr))
            ->whereDate('updated_at', '<=', max($weekEndStr, $monthEndStr))
            ->get(['id', 'updated_at'])
            ->groupBy(fn (StudyTask $task): string => $task->updated_at->toDateString());

        // 4. Weekly productivity (Monday - Sunday)
        $weeklyProductivity = [];
        $weeklyCompletedCount = 0;

        for ($i = 0; $i < 7; $i++) {
            $day = $weekStart->copy()->addDays($i);
            $dateKey = $day->toDateString();
            $dayCompleted = isset($completedTasksByDate[$dateKey])
                ? $completedTasksByDate[$dateKey]->count()
                : 0;
            $weeklyCompletedCount += $dayCompleted;

            $weeklyProductivity[] = [
                'day' => $day->format('D'),
                'date' => $dateKey,
                'study_hours' => round(($minutesByDate[$dateKey] ?? 0) / 60, 2),
                'sessions_count' => $sessionsCountByDate[$dateKey] ?? 0,
                'completed_tasks' => $dayCompleted,
            ];
        }

        // 5. Monthly productivity (every day of current calendar month)
        $monthlyProductivity = [];
        $monthlyCompletedCount = 0;
        $daysInMonth = $monthStart->daysInMonth;

        for ($d = 0; $d < $daysInMonth; $d++) {
            $day = $monthStart->copy()->addDays($d);
            $dateKey = $day->toDateString();
            $dayCompleted = isset($completedTasksByDate[$dateKey])
                ? $completedTasksByDate[$dateKey]->count()
                : 0;
            $monthlyCompletedCount += $dayCompleted;

            $monthlyProductivity[] = [
                'day' => $day->format('M j'),
                'day_number' => (int) $day->format('j'),
                'date' => $dateKey,
                'study_hours' => round(($minutesByDate[$dateKey] ?? 0) / 60, 2),
                'sessions_count' => $sessionsCountByDate[$dateKey] ?? 0,
                'completed_tasks' => $dayCompleted,
            ];
        }

        // 6. Subject-wise progress (tasks completion + actual study hours)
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

        $subjectProgress = $subjects->map(function (Subject $subject) use (
            $minutesBySubject,
            $sessionsCountBySubject,
        ): array {
            $total = (int) $subject->tasks_count;
            $completed = (int) $subject->completed_tasks_count;
            $subjMinutes = $minutesBySubject[$subject->id] ?? 0;

            return [
                'subject_id' => $subject->id,
                'subject_code' => $subject->subject_code,
                'subject_name' => $subject->subject_name,
                'color' => $subject->color,
                'total_tasks' => $total,
                'completed_tasks' => $completed,
                'pending_tasks' => (int) $subject->pending_tasks_count,
                'in_progress_tasks' => (int) $subject->in_progress_tasks_count,
                'completion_percentage' => $total > 0 ? round(($completed / $total) * 100, 1) : 0.0,
                'study_hours' => round($subjMinutes / 60, 2),
                'study_minutes' => $subjMinutes,
                'sessions_count' => $sessionsCountBySubject[$subject->id] ?? 0,
            ];
        })->values()->all();

        // 7. Study history (optionally filtered by subject_id owned by user)
        $historySessions = $allSessions
            ->when(
                $historySubjectId !== null,
                fn ($collection) => $collection->where('subject_id', $historySubjectId)
            )
            ->take(30)
            ->values();

        return [
            'overview' => [
                'total_subjects' => $subjects->count(),
                'total_tasks' => $totalTasks,
                'total_completed_tasks' => $completedTasks,
                'pending_tasks' => $pendingTasks,
                'in_progress_tasks' => $inProgressTasks,
                'task_completion_percentage' => $completionPercentage,
                'total_study_hours' => round($totalMinutes / 60, 2),
                'total_study_minutes' => $totalMinutes,
                'total_sessions' => $allSessions->count(),
                'weekly_study_hours' => round($weeklyMinutes / 60, 2),
                'weekly_completed_tasks' => $weeklyCompletedCount,
            ],
            'monthly_summary' => [
                'month' => $monthStart->format('F Y'),
                'start_date' => $monthStartStr,
                'end_date' => $monthEndStr,
                'study_hours' => round($monthlyMinutes / 60, 2),
                'study_minutes' => $monthlyMinutes,
                'sessions_count' => $monthlySessionCount,
                'completed_tasks' => $monthlyCompletedCount,
                'active_study_days' => count($monthlyActiveDates),
            ],
            'subject_progress' => $subjectProgress,
            'weekly_productivity' => $weeklyProductivity,
            'monthly_productivity' => $monthlyProductivity,
            'study_history' => StudySessionResource::collection($historySessions)->resolve(),
        ];
    }
}
