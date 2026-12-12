<?php

namespace App\Policies;

use App\Models\AiRecommendation;
use App\Models\User;

class AiRecommendationPolicy
{
    public function view(User $user, AiRecommendation $recommendation): bool
    {
        return $recommendation->user_id === $user->id;
    }

    public function delete(User $user, AiRecommendation $recommendation): bool
    {
        return $recommendation->user_id === $user->id;
    }
}
