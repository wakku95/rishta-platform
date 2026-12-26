<?php

namespace App\Http\Requests\Unlock;

use Illuminate\Foundation\Http\FormRequest;

class SendOtpRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        foreach (['phone_number', 'phone'] as $key) {
            if ($this->has($key) && is_string($this->input($key))) {
                $trimmed = trim($this->input($key));
                $hasPlus = str_starts_with($trimmed, '+');
                $digitsOnly = preg_replace('/[^0-9]/', '', $trimmed) ?? '';
                $cleaned = ($hasPlus ? '+' : '') . $digitsOnly;
                $this->merge([$key => $cleaned]);
            }
        }
    }

    public function rules(): array
    {
        $validatorClosure = function ($attribute, $value, $fail) {
            if ($value === null || $value === '') {
                return;
            }
            if ($this->parseAndNormalizePhone((string) $value) === null) {
                $fail('For Pakistan enter a valid mobile number (e.g. 03001234567). For Overseas WhatsApp include country code with + (e.g. +447700900123 or +971501234567).');
            }
        };

        return [
            'phone_number' => [
                'required_without:phone',
                'nullable',
                'string',
                $validatorClosure,
            ],
            'phone' => [
                'required_without:phone_number',
                'nullable',
                'string',
                $validatorClosure,
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'phone_number.required_without' => 'Please provide your mobile or WhatsApp number.',
            'phone.required_without' => 'Please provide your mobile or WhatsApp number.',
        ];
    }

    /**
     * Normalize phone number to standard E.164 format (e.g. +923001234567 or +447700900123).
     */
    public function normalizedPhoneNumber(): string
    {
        $raw = (string) ($this->input('phone_number') ?? $this->input('phone') ?? '');
        return $this->parseAndNormalizePhone($raw) ?? $raw;
    }

    /**
     * Whether the normalized phone number is a domestic Pakistani (+92) mobile number eligible for SMS OTP.
     */
    public function isPakistaniMobile(): bool
    {
        return str_starts_with($this->normalizedPhoneNumber(), '+92');
    }

    private function parseAndNormalizePhone(string $cleaned): ?string
    {
        // 1. Pakistani mobile number formats: +923xxxxxxxxx, 00923xxxxxxxxx, 923xxxxxxxxx, 03xxxxxxxxx, 3xxxxxxxxx
        if (preg_match('/^(?:(?:\+92)|(?:0092)|(?:92)|(?:0))?(3[0-9]{9})$/', $cleaned, $m)) {
            return '+92' . $m[1];
        }

        // Reject malformed +92 / 0092 numbers so Pakistani typos don't slip through as international
        if (str_starts_with($cleaned, '+92') || str_starts_with($cleaned, '0092')) {
            return null;
        }

        // 2. Explicit international format starting with + or 00 (ITU E.164: 8 to 15 total digits)
        if (str_starts_with($cleaned, '+')) {
            $digits = substr($cleaned, 1);
            if (preg_match('/^[1-9][0-9]{7,14}$/', $digits)) {
                return '+' . $digits;
            }
            return null;
        }

        if (str_starts_with($cleaned, '00')) {
            $digits = substr($cleaned, 2);
            if (preg_match('/^[1-9][0-9]{7,14}$/', $digits)) {
                return '+' . $digits;
            }
            return null;
        }

        // 3. Convenience for overseas profile holders who omit '+' (e.g. 447700900123 or 971501234567)
        $isUserOverseas = (bool) $this->user()?->profile?->isOverseas();
        if ($isUserOverseas && !str_starts_with($cleaned, '92') && preg_match('/^[1-9][0-9]{8,14}$/', $cleaned)) {
            return '+' . $cleaned;
        }

        return null;
    }
}
