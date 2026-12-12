<?php

namespace App\Policies;

use App\Models\AiNoteSummary;
use App\Models\User;

class AiNoteSummaryPolicy
{
    public function view(User $user, AiNoteSummary $summary): bool
    {
        return $summary->user_id === $user->id;
    }

    public function delete(User $user, AiNoteSummary $summary): bool
    {
        return $summary->user_id === $user->id;
    }
}
