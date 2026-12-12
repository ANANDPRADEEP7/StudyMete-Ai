<?php

namespace App\Services;

use App\Models\StudyNotification;
use App\Models\StudyPlan;
use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

class NotificationService
{
    /**
     * List notifications for the given user with optional unread/type filters.
     *
     * @param  array<string, mixed>  $filters
     * @return Collection<int, StudyNotification>
     */
    public function listForUser(User $user, array $filters = []): Collection
    {
        return StudyNotification::query()
            ->ownedBy($user)
            ->when(
                filter_var($filters['unread_only'] ?? false, FILTER_VALIDATE_BOOLEAN),
                fn ($q) => $q->unread(),
            )
            ->when(
                ! empty($filters['type']),
                fn ($q) => $q->where('type', $filters['type']),
            )
            ->orderBy('is_read', 'asc')
            ->latest('created_at')
            ->limit(100)
            ->get();
    }

    public function unreadCount(User $user): int
    {
        return StudyNotification::query()
            ->ownedBy($user)
            ->unread()
            ->count();
    }

    public function markAsRead(StudyNotification $notification): StudyNotification
    {
        if (! $notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => Carbon::now(),
            ]);
        }

        return $notification->fresh();
    }

    public function markAllAsRead(User $user): int
    {
        return StudyNotification::query()
            ->ownedBy($user)
            ->unread()
            ->update([
                'is_read' => true,
                'read_at' => Carbon::now(),
            ]);
    }

    public function delete(StudyNotification $notification): void
    {
        $notification->delete();
    }

    /**
     * Generate all due notifications for every registered user.
     */
    public function generateForAllUsers(?Carbon $now = null): int
    {
        $created = 0;

        User::query()->chunkById(100, function ($users) use (&$created, $now): void {
            foreach ($users as $user) {
                $created += $this->generateForUser($user, $now);
            }
        });

        return $created;
    }

    /**
     * Generate deduplicated notifications across all 5 reminder types for a student.
     */
    public function generateForUser(User $user, ?Carbon $now = null): int
    {
        $now = $now?->copy() ?? Carbon::now();
        $today = $now->copy()->startOfDay();
        $todayStr = $today->toDateString();
        $twoDaysOutStr = $today->copy()->addDays(2)->toDateString();
        $sevenDaysOutStr = $today->copy()->addDays(7)->toDateString();

        $created = 0;

        // 1. Upcoming task deadlines (due today through +2 days)
        $upcomingTasks = StudyTask::query()
            ->ownedBy($user)
            ->where('status', '!=', 'Completed')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '>=', $todayStr)
            ->whereDate('due_date', '<=', $twoDaysOutStr)
            ->with('subject:id,subject_code')
            ->get();

        foreach ($upcomingTasks as $task) {
            $dueStr = $task->due_date->toDateString();
            $daysLeft = (int) $today->diffInDays($task->due_date);
            $whenLabel = match ($daysLeft) {
                0 => 'due today',
                1 => 'due tomorrow',
                default => "due in {$daysLeft} days ({$dueStr})",
            };
            $prefix = $task->subject ? "[{$task->subject->subject_code}] " : '';

            if ($this->createOnce($user, [
                'type' => StudyNotification::TYPE_UPCOMING_TASK_DEADLINE,
                'title' => "Upcoming deadline: {$task->title}",
                'message' => "{$prefix}\"{$task->title}\" is {$whenLabel}.",
                'action_url' => '/tasks',
                'reference_type' => 'StudyTask',
                'reference_id' => $task->id,
                'reminder_date' => $todayStr,
            ])) {
                $created++;
            }
        }

        // 2. Overdue tasks
        $overdueTasks = StudyTask::query()
            ->ownedBy($user)
            ->where('status', '!=', 'Completed')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', $todayStr)
            ->with('subject:id,subject_code')
            ->get();

        foreach ($overdueTasks as $task) {
            $dueStr = $task->due_date->toDateString();
            $prefix = $task->subject ? "[{$task->subject->subject_code}] " : '';

            if ($this->createOnce($user, [
                'type' => StudyNotification::TYPE_OVERDUE_TASK,
                'title' => "Overdue task: {$task->title}",
                'message' => "{$prefix}\"{$task->title}\" was due on {$dueStr}.",
                'action_url' => '/tasks',
                'reference_type' => 'StudyTask',
                'reference_id' => $task->id,
                'reminder_date' => $todayStr,
            ])) {
                $created++;
            }
        }

        // 3. Upcoming study sessions starting within the next 2 hours today
        $windowStart = $now->format('H:i:s');
        $windowEnd = $now->copy()->addHours(2);
        $windowEndTime = $windowEnd->isSameDay($now) ? $windowEnd->format('H:i:s') : '23:59:59';

        $upcomingSessions = StudySession::query()
            ->ownedBy($user)
            ->whereDate('study_date', $todayStr)
            ->where('start_time', '>=', $windowStart)
            ->where('start_time', '<=', $windowEndTime)
            ->with('subject:id,subject_code,subject_name')
            ->get();

        foreach ($upcomingSessions as $session) {
            $start = substr((string) $session->start_time, 0, 5);
            $end = substr((string) $session->end_time, 0, 5);
            $code = $session->subject?->subject_code ?? 'Study';

            if ($this->createOnce($user, [
                'type' => StudyNotification::TYPE_UPCOMING_STUDY_SESSION,
                'title' => "Upcoming session: {$session->topic}",
                'message' => "[{$code}] Scheduled today from {$start} to {$end}.",
                'action_url' => '/timetable',
                'reference_type' => 'StudySession',
                'reference_id' => $session->id,
                'reminder_date' => $todayStr,
            ])) {
                $created++;
            }
        }

        // 4. Daily study reminder (at most once per day when student has today's sessions or open tasks)
        $todaySessionCount = StudySession::query()
            ->ownedBy($user)
            ->whereDate('study_date', $todayStr)
            ->count();

        $openTasksCount = StudyTask::query()
            ->ownedBy($user)
            ->where('status', '!=', 'Completed')
            ->count();

        if ($todaySessionCount > 0 || $openTasksCount > 0) {
            if ($this->createOnce($user, [
                'type' => StudyNotification::TYPE_DAILY_STUDY_REMINDER,
                'title' => 'Daily Study Reminder',
                'message' => "You have {$todaySessionCount} study session(s) scheduled today and {$openTasksCount} open task(s) in your plan.",
                'action_url' => '/timetable',
                'reference_type' => 'DailyReminder',
                'reference_id' => $user->id,
                'reminder_date' => $todayStr,
            ])) {
                $created++;
            }
        }

        // 5. Exam reminders (saved AI study plans with exam_date within next 7 days)
        $upcomingExams = StudyPlan::query()
            ->ownedBy($user)
            ->whereDate('exam_date', '>=', $todayStr)
            ->whereDate('exam_date', '<=', $sevenDaysOutStr)
            ->get();

        foreach ($upcomingExams as $plan) {
            $daysUntilExam = (int) $today->diffInDays($plan->exam_date);
            $examLabel = match ($daysUntilExam) {
                0 => 'is today',
                1 => 'is tomorrow',
                default => "is in {$daysUntilExam} days ({$plan->exam_date->toDateString()})",
            };

            if ($this->createOnce($user, [
                'type' => StudyNotification::TYPE_EXAM_REMINDER,
                'title' => "Exam reminder: {$plan->subject_name}",
                'message' => "Your {$plan->subject_name} exam {$examLabel}. Review your final revision schedule.",
                'action_url' => '/ai-planner',
                'reference_type' => 'StudyPlan',
                'reference_id' => $plan->id,
                'reminder_date' => $todayStr,
            ])) {
                $created++;
            }
        }

        return $created;
    }

    /**
     * Insert a notification only if its deduplication key does not already exist.
     *
     * @param  array<string, mixed>  $attributes
     */
    private function createOnce(User $user, array $attributes): bool
    {
        $dedupKey = implode(':', [
            $user->id,
            $attributes['type'],
            $attributes['reference_type'] ?? 'none',
            $attributes['reference_id'] ?? 0,
            $attributes['reminder_date'],
        ]);

        if (StudyNotification::where('dedup_key', $dedupKey)->exists()) {
            return false;
        }

        StudyNotification::create([
            'user_id' => $user->id,
            'type' => $attributes['type'],
            'title' => $attributes['title'],
            'message' => $attributes['message'],
            'action_url' => $attributes['action_url'] ?? null,
            'reference_type' => $attributes['reference_type'] ?? null,
            'reference_id' => $attributes['reference_id'] ?? null,
            'reminder_date' => $attributes['reminder_date'],
            'dedup_key' => $dedupKey,
            'is_read' => false,
        ]);

        return true;
    }
}
