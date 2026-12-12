<?php

namespace App\Http\Requests\API\Timetable;

use App\Models\StudySession;

class UpdateStudySessionRequest extends StoreStudySessionRequest
{
    public function authorize(): bool
    {
        $session = $this->route('study_session');

        return $session instanceof StudySession
            && $this->user() !== null
            && $this->user()->can('update', $session);
    }
}
