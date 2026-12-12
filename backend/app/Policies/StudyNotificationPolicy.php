<?php

namespace App\Policies;

use App\Models\StudyNotification;
use App\Models\User;

class StudyNotificationPolicy
{
    public function view(User $user, StudyNotification $studyNotification): bool
    {
        return $studyNotification->user_id === $user->id;
    }

    public function update(User $user, StudyNotification $studyNotification): bool
    {
        return $studyNotification->user_id === $user->id;
    }

    public function delete(User $user, StudyNotification $studyNotification): bool
    {
        return $studyNotification->user_id === $user->id;
    }
}
