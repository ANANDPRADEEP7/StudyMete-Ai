<?php

namespace App\Services;

use App\Models\Subject;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class SubjectService
{
    /**
     * List all subjects belonging to the given user, optionally filtered by search term.
     *
     * @return Collection<int, Subject>
     */
    public function listForUser(User $user, ?string $search = null): Collection
    {
        return Subject::query()
            ->ownedBy($user)
            ->search($search)
            ->withCount('tasks')
            ->latest('updated_at')
            ->get();
    }

    /**
     * Load a subject along with its tasks and task count.
     */
    public function getWithTasks(Subject $subject): Subject
    {
        return $subject
            ->loadCount('tasks')
            ->load(['tasks' => fn ($query) => $query->latest('created_at')]);
    }

    /**
     * Create a new subject owned by the given user.
     *
     * @param  array<string, mixed>  $data
     */
    public function createForUser(User $user, array $data): Subject
    {
        $subject = Subject::create([
            'user_id' => $user->id,
            'subject_name' => $data['subject_name'],
            'subject_code' => $data['subject_code'],
            'description' => $data['description'] ?? null,
            'color' => $data['color'] ?? '#4f46e5',
        ]);

        return $subject->loadCount('tasks');
    }

    /**
     * Update an existing subject.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(Subject $subject, array $data): Subject
    {
        $subject->update([
            'subject_name' => $data['subject_name'],
            'subject_code' => $data['subject_code'],
            'description' => $data['description'] ?? null,
            'color' => $data['color'] ?? $subject->color,
        ]);

        return $subject->fresh()->loadCount('tasks');
    }

    /**
     * Delete an existing subject.
     */
    public function delete(Subject $subject): void
    {
        $subject->delete();
    }
}
