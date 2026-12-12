<?php

namespace App\Services;

use App\Models\StudyTask;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;

class StudyTaskService
{
    /**
     * List filtered tasks belonging to the given user.
     *
     * @param  array<string, mixed>  $filters
     * @return Collection<int, StudyTask>
     */
    public function listForUser(User $user, array $filters = []): Collection
    {
        return StudyTask::query()
            ->ownedBy($user)
            ->filter($filters)
            ->with('subject:id,subject_name,subject_code,color')
            ->orderByRaw("CASE WHEN status = 'Completed' THEN 1 ELSE 0 END ASC")
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC')
            ->orderBy('due_date', 'asc')
            ->latest('created_at')
            ->get();
    }

    /**
     * Compute aggregate task counts for the user's dashboard summary.
     *
     * @return array<string, int>
     */
    public function summaryForUser(User $user): array
    {
        $today = Carbon::today()->toDateString();

        $row = StudyTask::query()
            ->ownedBy($user)
            ->selectRaw('COUNT(*) as total')
            ->selectRaw("SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending")
            ->selectRaw("SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress")
            ->selectRaw("SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed")
            ->selectRaw("SUM(CASE WHEN due_date IS NOT NULL AND DATE(due_date) < ? AND status != 'Completed' THEN 1 ELSE 0 END) as overdue", [$today])
            ->first();

        return [
            'total' => (int) ($row->total ?? 0),
            'pending' => (int) ($row->pending ?? 0),
            'in_progress' => (int) ($row->in_progress ?? 0),
            'completed' => (int) ($row->completed ?? 0),
            'overdue' => (int) ($row->overdue ?? 0),
        ];
    }

    /**
     * Create a new task owned by the given user.
     *
     * @param  array<string, mixed>  $data
     */
    public function createForUser(User $user, array $data): StudyTask
    {
        $task = StudyTask::create([
            'user_id' => $user->id,
            'subject_id' => $data['subject_id'],
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'start_date' => $data['start_date'] ?? null,
            'due_date' => $data['due_date'] ?? null,
            'priority' => $data['priority'],
            'status' => $data['status'],
        ]);

        return $task->load('subject:id,subject_name,subject_code,color');
    }

    /**
     * Update an existing task.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(StudyTask $task, array $data): StudyTask
    {
        $task->update([
            'subject_id' => $data['subject_id'],
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'start_date' => $data['start_date'] ?? null,
            'due_date' => $data['due_date'] ?? null,
            'priority' => $data['priority'],
            'status' => $data['status'],
        ]);

        return $task->fresh()->load('subject:id,subject_name,subject_code,color');
    }

    /**
     * Update only the status of an existing task.
     */
    public function updateStatus(StudyTask $task, string $status): StudyTask
    {
        $task->update(['status' => $status]);

        return $task->fresh()->load('subject:id,subject_name,subject_code,color');
    }

    /**
     * Delete an existing task.
     */
    public function delete(StudyTask $task): void
    {
        $task->delete();
    }
}
