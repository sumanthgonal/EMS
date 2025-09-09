<?php

namespace Tests\Unit;

use Tests\TestCase;
use App\Services\EventService;
use App\Models\Event;
use App\Models\Attendee;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Carbon\Carbon;

class EventServiceTest extends TestCase
{
    use RefreshDatabase;

    private EventService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = new EventService();
    }

    public function test_create_event_stores_in_database()
    {
        $data = [
            'name' => 'Unit Test Event',
            'location' => 'Test Location',
            'start_time' => '2024-12-25 10:00:00',
            'end_time' => '2024-12-25 12:00:00',
            'max_capacity' => 50,
            'timezone' => 'Asia/Kolkata'
        ];

        $event = $this->service->createEvent($data);

        $this->assertInstanceOf(Event::class, $event);
        $this->assertEquals('Unit Test Event', $event->name);
        $this->assertEquals(50, $event->max_capacity);
    }

    public function test_get_upcoming_events_filters_past_events()
    {
        Event::factory()->count(2)->create([
            'start_time' => Carbon::now()->addDays(1)
        ]);

        Event::factory()->count(3)->create([
            'start_time' => Carbon::now()->subDays(1)
        ]);

        $events = $this->service->getUpcomingEvents();

        $this->assertCount(2, $events);
    }

    public function test_register_attendee_validates_capacity()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->addDays(1),
            'max_capacity' => 1
        ]);

        Attendee::factory()->create([
            'event_id' => $event->id
        ]);

        $result = $this->service->registerAttendee($event->id, [
            'name' => 'Test User',
            'email' => 'test@example.com'
        ]);

        $this->assertFalse($result['success']);
        $this->assertEquals('Event is at maximum capacity', $result['message']);
    }

    public function test_register_attendee_prevents_duplicate_email()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->addDays(1),
            'max_capacity' => 10
        ]);

        Attendee::factory()->create([
            'event_id' => $event->id,
            'email' => 'existing@example.com'
        ]);

        $result = $this->service->registerAttendee($event->id, [
            'name' => 'Another User',
            'email' => 'existing@example.com'
        ]);

        $this->assertFalse($result['success']);
        $this->assertEquals('Email already registered for this event', $result['message']);
    }

    public function test_cannot_register_for_past_events()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->subDays(1),
            'max_capacity' => 10
        ]);

        $result = $this->service->registerAttendee($event->id, [
            'name' => 'Test User',
            'email' => 'test@example.com'
        ]);

        $this->assertFalse($result['success']);
        $this->assertEquals('Cannot register for past events', $result['message']);
    }

    public function test_get_event_attendees_returns_paginated_results()
    {
        $event = Event::factory()->create();
        
        Attendee::factory()->count(25)->create([
            'event_id' => $event->id
        ]);

        $attendees = $this->service->getEventAttendees($event->id, 10);

        $this->assertEquals(10, $attendees->perPage());
        $this->assertEquals(25, $attendees->total());
        $this->assertEquals(3, $attendees->lastPage());
    }
}