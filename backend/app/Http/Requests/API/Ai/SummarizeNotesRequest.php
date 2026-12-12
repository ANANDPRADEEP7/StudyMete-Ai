<?php

namespace App\Http\Requests\API\Ai;

use App\Models\AiNoteSummary;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SummarizeNotesRequest extends FormRequest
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
                'nullable',
                'integer',
                Rule::exists('subjects', 'id')->where('user_id', $this->user()->id),
            ],
            'title' => ['nullable', 'string', 'min:2', 'max:180'],
            'notes' => ['required', 'string', 'min:30', 'max:25000'],
            'summary_length' => ['required', 'string', Rule::in(AiNoteSummary::SUMMARY_LENGTHS)],
        ];
    }
}
