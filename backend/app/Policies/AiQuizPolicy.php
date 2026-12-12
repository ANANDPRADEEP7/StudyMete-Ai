<?php

namespace App\Policies;

use App\Models\AiQuiz;
use App\Models\User;

class AiQuizPolicy
{
    public function view(User $user, AiQuiz $quiz): bool
    {
        return $quiz->user_id === $user->id;
    }

    public function update(User $user, AiQuiz $quiz): bool
    {
        return $quiz->user_id === $user->id;
    }

    public function delete(User $user, AiQuiz $quiz): bool
    {
        return $quiz->user_id === $user->id;
    }
}
