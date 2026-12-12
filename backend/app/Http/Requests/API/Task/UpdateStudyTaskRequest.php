<?php

namespace App\Http\Requests\API\Task;

use App\Models\StudyTask;

class UpdateStudyTaskRequest extends StoreStudyTaskRequest
{
    public function authorize(): bool
    {
        $task = $this->route('task');

        return $task instanceof StudyTask
            && $this->user() !== null
            && $this->user()->can('update', $task);
    }
}
