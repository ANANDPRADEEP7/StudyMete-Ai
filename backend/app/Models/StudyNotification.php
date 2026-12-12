<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudyNotification extends Model
{
    use HasFactory;

    public const TYPE_UPCOMING_TASK_DEADLINE = 'upcoming_task_deadline';

    public const TYPE_OVERDUE_TASK = 'overdue_task';

    public const TYPE_UPCOMING_STUDY_SESSION = 'upcoming_study_session';

    public const TYPE_DAILY_STUDY_REMINDER = 'daily_study_reminder';

    public const TYPE_EXAM_REMINDER = 'exam_reminder';

    public const TYPES = [
        self::TYPE_UPCOMING_TASK_DEADLINE,
        self::TYPE_OVERDUE_TASK,
        self::TYPE_UPCOMING_STUDY_SESSION,
        self::TYPE_DAILY_STUDY_REMINDER,
        self::TYPE_EXAM_REMINDER,
    ];

    protected $table = 'notifications';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'type',
        'title',
        'message',
        'action_url',
        'reference_type',
        'reference_id',
        'reminder_date',
        'dedup_key',
        'is_read',
        'read_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'reminder_date' => 'date',
            'is_read' => 'boolean',
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeOwnedBy(Builder $query, User $user): Builder
    {
        return $query->where('user_id', $user->id);
    }

    public function scopeUnread(Builder $query): Builder
    {
        return $query->where('is_read', false);
    }
}
