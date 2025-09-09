<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class CreateEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string', 'max:255'],
            'start_time' => ['required', 'date', 'after:now'],
            'end_time' => ['required', 'date', 'after:start_time'],
            'max_capacity' => ['required', 'integer', 'min:1', 'max:10000'],
            'timezone' => ['nullable', 'string', 'timezone']
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Event name is required',
            'location.required' => 'Event location is required',
            'start_time.required' => 'Start time is required',
            'start_time.after' => 'Start time must be in the future',
            'end_time.required' => 'End time is required',
            'end_time.after' => 'End time must be after start time',
            'max_capacity.required' => 'Maximum capacity is required',
            'max_capacity.min' => 'Maximum capacity must be at least 1',
            'timezone.timezone' => 'Invalid timezone provided'
        ];
    }
}