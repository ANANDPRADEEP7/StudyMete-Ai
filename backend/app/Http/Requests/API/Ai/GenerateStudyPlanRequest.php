<?php

namespace App\Http\Requests\API\Ai;

use App\Models\StudyPlan;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GenerateStudyPlanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('topics'))) {
            $items = preg_split('/[\r\n,]+/', $this->input('topics')) ?: [];
            $cleaned = array_values(array_filter(array_map('trim', $items), fn (string $v): bool => $v !== ''));
            $this->merge(['topics' => $cleaned]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'subject_id' => [
                'nullable',
                'integer',
                Rule::exists('subjects', 'id')->where('user_id', $this->user()->id),
            ],
            'subject_name' => ['required', 'string', 'min:2', 'max:120'],
            'exam_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:today'],
            'available_hours_per_day' => ['required', 'numeric', 'min:0.5', 'max:16'],
            'topics' => ['required', 'array', 'min:1', 'max:30'],
            'topics.*' => ['required', 'string', 'min:1', 'max:150'],
            'preparation_level' => ['required', 'string', Rule::in(StudyPlan::PREPARATION_LEVELS)],
            'preferred_session_duration' => ['required', 'integer', 'min:15', 'max:240'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'exam_date.after_or_equal' => 'Exam date must be today or in the future.',
            'topics.required' => 'Please provide at least one topic to study.',
        ];
    }
}
