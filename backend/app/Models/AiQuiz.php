<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiQuiz extends Model
{
    use HasFactory;

    public const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'subject_id',
        'title',
        'topic',
        'difficulty',
        'question_count',
        'questions',
        'user_answers',
        'score',
        'percentage',
        'completed_at',
        'ai_provider',
        'ai_model',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'question_count' => 'integer',
            'questions' => 'array',
            'user_answers' => 'array',
            'score' => 'integer',
            'percentage' => 'float',
            'completed_at' => 'datetime',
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
