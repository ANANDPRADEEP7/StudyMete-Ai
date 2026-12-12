<?php

namespace App\Http\Requests\API\Task;

use App\Models\StudyTask;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudyTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'subject_id' => [
                'required',
                'integer',
                Rule::exists('subjects', 'id')->where('user_id', $this->user()->id),
            ],
            'title' => ['required', 'string', 'min:2', 'max:180'],
            'description' => ['nullable', 'string', 'max:2000'],
            'start_date' => ['nullable', 'date'],
            'due_date' => array_filter([
                'nullable',
                'date',
                $this->filled('start_date') ? 'after_or_equal:start_date' : null,
            ]),
            'priority' => ['required', 'string', Rule::in(StudyTask::PRIORITIES)],
            'status' => ['required', 'string', Rule::in(StudyTask::STATUSES)],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'subject_id.exists' => 'Selected subject does not exist or does not belong to your account.',
        ];
    }
}
