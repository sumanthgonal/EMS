<?php

namespace App\Http\Controllers;

use App\Http\Requests\CreateEventRequest;
use App\Http\Requests\RegisterAttendeeRequest;
use App\Services\EventService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function __construct(
        private EventService $eventService
    ) {}

    public function store(CreateEventRequest $request): JsonResponse
    {
        $event = $this->eventService->createEvent($request->validated());

        return response()->json([
            'success' => true,
            'message' => 'Event created successfully',
            'data' => $event
        ], 201);
    }

    public function index(Request $request): JsonResponse
    {
        $timezone = $request->header('X-Timezone', $request->query('timezone'));
        $events = $this->eventService->getUpcomingEvents($timezone);

        return response()->json([
            'success' => true,
            'data' => $events
        ]);
    }

    public function registerAttendee(RegisterAttendeeRequest $request, int $eventId): JsonResponse
    {
        $result = $this->eventService->registerAttendee($eventId, $request->validated());

        if (!$result['success']) {
            return response()->json([
                'success' => false,
                'message' => $result['message']
            ], $result['code']);
        }

        return response()->json([
            'success' => true,
            'message' => $result['message'],
            'data' => $result['data']
        ], 201);
    }

    public function getAttendees(Request $request, int $eventId): JsonResponse
    {
        $perPage = $request->query('per_page', 10);
        $attendees = $this->eventService->getEventAttendees($eventId, $perPage);

        return response()->json([
            'success' => true,
            'data' => $attendees
        ]);
    }

    public function show(Request $request, int $eventId): JsonResponse
    {
        $timezone = $request->header('X-Timezone', $request->query('timezone'));
        $event = $this->eventService->getEventWithDetails($eventId, $timezone);

        return response()->json([
            'success' => true,
            'data' => $event
        ]);
    }
}