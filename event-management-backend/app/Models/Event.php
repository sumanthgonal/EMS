<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Carbon\Carbon;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'location',
        'start_time',
        'end_time',
        'max_capacity',
        'timezone'
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
        'max_capacity' => 'integer'
    ];

    protected $appends = ['current_attendees_count', 'is_full', 'is_upcoming'];

    public function attendees(): HasMany
    {
        return $this->hasMany(Attendee::class);
    }

    public function getCurrentAttendeesCountAttribute(): int
    {
        return $this->attendees()->count();
    }

    public function getIsFullAttribute(): bool
    {
        return $this->current_attendees_count >= $this->max_capacity;
    }

    public function getIsUpcomingAttribute(): bool
    {
        return $this->start_time > now();
    }

    public function hasAttendeeWithEmail(string $email): bool
    {
        return $this->attendees()->where('email', $email)->exists();
    }

    public function canRegisterAttendee(): bool
    {
        return !$this->is_full && $this->is_upcoming;
    }

    public function getStartTimeInTimezone(string $timezone): string
    {
        return Carbon::parse($this->start_time)
            ->timezone($this->timezone)
            ->timezone($timezone)
            ->toIso8601String();
    }

    public function getEndTimeInTimezone(string $timezone): string
    {
        return Carbon::parse($this->end_time)
            ->timezone($this->timezone)
            ->timezone($timezone)
            ->toIso8601String();
    }

    public function scopeUpcoming($query)
    {
        return $query->where('start_time', '>', now())
            ->orderBy('start_time', 'asc');
    }
}