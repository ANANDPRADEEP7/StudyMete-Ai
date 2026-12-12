<?php

namespace App\Services;

use App\Models\StudySession;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class StudySessionService
{
    /**
     * List study sessions for the given user with optional week/date/subject filters.
     *
     * @param  array<string, mixed>  $filters
     * @return Collection<int, StudySession>
     */
    public function listForUser(User $user, array $filters = []): Collection
    {
        $query = StudySession::query()
            ->ownedBy($user)
            ->with('subject:id,subject_name,subject_code,color');

        if (! empty($filters['study_date'])) {
            $query->whereDate('study_date', $filters['study_date']);
        } elseif (! empty($filters['week_start'])) {
            $weekStart = Carbon::parse((string) $filters['week_start'])->startOfDay();
            $weekEnd = $weekStart->copy()->addDays(6);
            $query->betweenDates($weekStart->toDateString(), $weekEnd->toDateString());
        } elseif (! empty($filters['start_date']) && ! empty($filters['end_date'])) {
            $query->betweenDates((string) $filters['start_date'], (string) $filters['end_date']);
        }

        if (! empty($filters['subject_id'])) {
            $query->where('subject_id', (int) $filters['subject_id']);
        }

        return $query
            ->orderBy('study_date', 'asc')
            ->orderBy('start_time', 'asc')
            ->get();
    }

    /**
     * Get today's scheduled study sessions for the given user.
     *
     * @return Collection<int, StudySession>
     */
    public function todayForUser(User $user): Collection
    {
        return $this->listForUser($user, [
            'study_date' => Carbon::today()->toDateString(),
        ]);
    }

    /**
     * Create a new study session after ensuring no overlapping session exists.
     *
     * @param  array<string, mixed>  $data
     */
    public function createForUser(User $user, array $data): StudySession
    {
        $startTime = $this->toSqlTime($data['start_time']);
        $endTime = $this->toSqlTime($data['end_time']);

        $this->assertNoOverlap($user, $data['study_date'], $startTime, $endTime);

        $session = StudySession::create([
            'user_id' => $user->id,
            'subject_id' => $data['subject_id'],
            'study_date' => $data['study_date'],
            'start_time' => $startTime,
            'end_time' => $endTime,
            'topic' => $data['topic'],
            'notes' => $data['notes'] ?? null,
        ]);

        return $session->load('subject:id,subject_name,subject_code,color');
    }

    /**
     * Update an existing study session after ensuring no overlapping session exists.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(StudySession $session, array $data): StudySession
    {
        $startTime = $this->toSqlTime($data['start_time']);
        $endTime = $this->toSqlTime($data['end_time']);

        $this->assertNoOverlap(
            $session->user,
            $data['study_date'],
            $startTime,
            $endTime,
            $session->id,
        );

        $session->update([
            'subject_id' => $data['subject_id'],
            'study_date' => $data['study_date'],
            'start_time' => $startTime,
            'end_time' => $endTime,
            'topic' => $data['topic'],
            'notes' => $data['notes'] ?? null,
        ]);

        return $session->fresh()->load('subject:id,subject_name,subject_code,color');
    }

    /**
     * Delete an existing study session.
     */
    public function delete(StudySession $session): void
    {
        $session->delete();
    }

    /**
     * Verify that the given date/time window does not overlap any existing session for the user.
     */
    private function assertNoOverlap(
        User $user,
        string $studyDate,
        string $startTime,
        string $endTime,
        ?int $ignoreId = null,
    ): void {
        $conflict = StudySession::query()
            ->ownedBy($user)
            ->overlapping($studyDate, $startTime, $endTime, $ignoreId)
            ->first();

        if ($conflict !== null) {
            $conflictStart = substr((string) $conflict->start_time, 0, 5);
            $conflictEnd = substr((string) $conflict->end_time, 0, 5);

            throw ValidationException::withMessages([
                'start_time' => [
                    "This study session overlaps with \"{$conflict->topic}\" ({$conflictStart} - {$conflictEnd}).",
                ],
            ]);
        }
    }

    private function toSqlTime(string $time): string
    {
        return strlen($time) === 5 ? $time.':00' : $time;
    }
}
