<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AiNoteSummary extends Model
{
    use HasFactory;

    public const SUMMARY_LENGTHS = ['Brief', 'Detailed'];

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'subject_id',
        'title',
        'original_notes',
        'summary_length',
        'concise_summary',
        'important_points',
        'key_terms',
        'review_questions',
        'ai_provider',
        'ai_model',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'important_points' => 'array',
            'key_terms' => 'array',
            'review_questions' => 'array',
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
