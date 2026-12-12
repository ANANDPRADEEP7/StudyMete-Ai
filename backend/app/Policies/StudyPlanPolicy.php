<?php

namespace App\Policies;

use App\Models\StudyPlan;
use App\Models\User;

class StudyPlanPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, StudyPlan $studyPlan): bool
    {
        return $studyPlan->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function delete(User $user, StudyPlan $studyPlan): bool
    {
        return $studyPlan->user_id === $user->id;
    }
}
