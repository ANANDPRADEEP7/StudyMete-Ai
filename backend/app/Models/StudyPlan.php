<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudyPlan extends Model
{
    use HasFactory;

    public const PREPARATION_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'subject_id',
        'subject_name',
        'start_date',
        'exam_date',
        'available_hours_per_day',
        'topics',
        'preparation_level',
        'preferred_session_duration',
        'plan_title',
        'summary',
        'break_strategy',
        'plan_data',
        'ai_provider',
        'ai_model',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'start_date' => 'date',
            'exam_date' => 'date',
            'available_hours_per_day' => 'float',
            'preferred_session_duration' => 'integer',
            'topics' => 'array',
            'plan_data' => 'array',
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
}
