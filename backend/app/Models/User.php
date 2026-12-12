<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'institution', 'study_goal'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    public function subjects(): HasMany
    {
        return $this->hasMany(Subject::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(StudyTask::class, 'user_id');
    }

    public function studySessions(): HasMany
    {
        return $this->hasMany(StudySession::class, 'user_id');
    }

    public function studyPlans(): HasMany
    {
        return $this->hasMany(StudyPlan::class, 'user_id');
    }

    public function studyNotifications(): HasMany
    {
        return $this->hasMany(StudyNotification::class, 'user_id');
    }

    public function aiChatConversations(): HasMany
    {
        return $this->hasMany(AiChatConversation::class, 'user_id');
    }

    public function aiRecommendations(): HasMany
    {
        return $this->hasMany(AiRecommendation::class, 'user_id');
    }

    public function aiQuizzes(): HasMany
    {
        return $this->hasMany(AiQuiz::class, 'user_id');
    }

    public function aiNoteSummaries(): HasMany
    {
        return $this->hasMany(AiNoteSummary::class, 'user_id');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }
}
