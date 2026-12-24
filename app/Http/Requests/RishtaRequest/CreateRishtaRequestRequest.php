<?php

namespace App\Http\Requests\RishtaRequest;

use Illuminate\Foundation\Http\FormRequest;

class CreateRishtaRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'profile_code' => ['required', 'string', 'regex:/^RK-[A-Z0-9]{6}$/'],
            'sender_intro' => ['nullable', 'string', 'max:2500'],
            'sender_questions' => ['required', 'string', 'min:10', 'max:2500'],
        ];
    }

    public function messages(): array
    {
        return [
            'profile_code.required' => 'Candidate profile code is required.',
            'profile_code.regex' => 'Invalid candidate profile code format.',
            'sender_questions.required' => 'Please write at least one question for the candidate before submitting your proposal.',
            'sender_questions.min' => 'Please write a clear question for the candidate (at least 10 characters).',
        ];
    }
}
