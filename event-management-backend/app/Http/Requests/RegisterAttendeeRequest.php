<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterAttendeeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255']
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Attendee name is required',
            'email.required' => 'Attendee email is required',
            'email.email' => 'Please provide a valid email address'
        ];
    }
}