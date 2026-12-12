<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

class StudyTask extends Model
{
    use HasFactory;

    public const PRIORITIES = ['Low', 'Medium', 'High'];

    public const STATUSES = ['Pending', 'In Progress', 'Completed'];

    protected $table = 'tasks';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'subject_id',
        'title',
        'description',
        'start_date',
        'due_date',
        'priority',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'due_date' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function subject(): BelongsTo
    {
        return $this->belongsTo(Subject::class);
    }

    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->where('user_id', $user->id);
    }

    /**
     * Apply search and attribute filters to the task query.
     *
     * @param  array<string, mixed>  $filters
     */
    public function scopeFilter(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $query->where(function (Builder $subQuery) use ($search): void {
                $like = '%'.$search.'%';
                $subQuery->where('title', 'like', $like)
                    ->orWhere('description', 'like', $like);
            });
        }

        if (! empty($filters['subject_id'])) {
            $query->where('subject_id', (int) $filters['subject_id']);
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['priority'])) {
            $query->where('priority', $filters['priority']);
        }

        $due = $filters['due'] ?? null;
        $today = Carbon::today()->toDateString();

        if ($due === 'overdue') {
            $query->whereNotNull('due_date')
                ->whereDate('due_date', '<', $today)
                ->where('status', '!=', 'Completed');
        } elseif ($due === 'today') {
            $query->whereNotNull('due_date')
                ->whereDate('due_date', '=', $today);
        } elseif ($due === 'upcoming') {
            $query->whereNotNull('due_date')
                ->whereDate('due_date', '>=', $today)
                ->where('status', '!=', 'Completed');
        }

        return $query;
    }
}
