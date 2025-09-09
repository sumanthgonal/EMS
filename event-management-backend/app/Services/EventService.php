<?php

namespace App\Services;

use App\Models\Event;
use App\Models\Attendee;
use Illuminate\Support\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Carbon\Carbon;

class EventService
{
    public function createEvent(array $data): Event
    {
        $timezone = $data['timezone'] ?? config('app.default_timezone', 'Asia/Kolkata');
        
        $startTime = Carbon::parse($data['start_time'], $timezone)->utc();
        $endTime = Carbon::parse($data['end_time'], $timezone)->utc();

        return Event::create([
            'name' => $data['name'],
            'location' => $data['location'],
            'start_time' => $startTime,
            'end_time' => $endTime,
            'max_capacity' => $data['max_capacity'],
            'timezone' => $timezone
        ]);
    }

    public function getUpcomingEvents(string $timezone = null): Collection
    {
        $events = Event::upcoming()
            ->withCount('attendees')
            ->get();

        if ($timezone) {
            $events->transform(function ($event) use ($timezone) {
                $event->start_time_display = $event->getStartTimeInTimezone($timezone);
                $event->end_time_display = $event->getEndTimeInTimezone($timezone);
                return $event;
            });
        }

        return $events;
    }

    public function registerAttendee(int $eventId, array $data): array
    {
        $event = Event::findOrFail($eventId);

        if (!$event->is_upcoming) {
            return [
                'success' => false,
                'message' => 'Cannot register for past events',
                'code' => 400
            ];
        }

        if ($event->hasAttendeeWithEmail($data['email'])) {
            return [
                'success' => false,
                'message' => 'Email already registered for this event',
                'code' => 409
            ];
        }

        if ($event->is_full) {
            return [
                'success' => false,
                'message' => 'Event is at maximum capacity',
                'code' => 400
            ];
        }

        $attendee = $event->attendees()->create([
            'name' => $data['name'],
            'email' => $data['email']
        ]);

        return [
            'success' => true,
            'data' => $attendee,
            'message' => 'Successfully registered for the event'
        ];
    }

    public function getEventAttendees(int $eventId, int $perPage = 10): LengthAwarePaginator
    {
        $event = Event::findOrFail($eventId);
        
        return $event->attendees()
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);
    }

    public function getEventWithDetails(int $eventId, string $timezone = null): Event
    {
        $event = Event::withCount('attendees')->findOrFail($eventId);
        
        if ($timezone) {
            $event->start_time_display = $event->getStartTimeInTimezone($timezone);
            $event->end_time_display = $event->getEndTimeInTimezone($timezone);
        }
        
        return $event;
    }
}