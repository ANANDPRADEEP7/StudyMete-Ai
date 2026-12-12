<?php

namespace App\Http\Requests\API\Subject;

use App\Models\Subject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        $subject = $this->route('subject');

        return $subject instanceof Subject
            && $this->user() !== null
            && $this->user()->can('update', $subject);
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('subject_code')) {
            $this->merge([
                'subject_code' => strtoupper(trim((string) $this->input('subject_code'))),
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Subject $subject */
        $subject = $this->route('subject');

        return [
            'subject_name' => ['required', 'string', 'min:2', 'max:120'],
            'subject_code' => [
                'required',
                'string',
                'min:2',
                'max:30',
                Rule::unique('subjects', 'subject_code')
                    ->where('user_id', $this->user()->id)
                    ->ignore($subject->id),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
        ];
    }
}
