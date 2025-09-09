<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\Event;
use App\Models\Attendee;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Carbon\Carbon;

class EventApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_create_event()
    {
        $eventData = [
            'name' => 'Test Event',
            'location' => 'Test Location',
            'start_time' => Carbon::now()->addDays(1)->toDateTimeString(),
            'end_time' => Carbon::now()->addDays(1)->addHours(2)->toDateTimeString(),
            'max_capacity' => 100,
            'timezone' => 'Asia/Kolkata'
        ];

        $response = $this->postJson('/api/events', $eventData);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Event created successfully'
            ]);

        $this->assertDatabaseHas('events', [
            'name' => 'Test Event',
            'location' => 'Test Location',
            'max_capacity' => 100
        ]);
    }

    public function test_cannot_create_event_with_past_date()
    {
        $eventData = [
            'name' => 'Test Event',
            'location' => 'Test Location',
            'start_time' => Carbon::now()->subDays(1)->toDateTimeString(),
            'end_time' => Carbon::now()->subDays(1)->addHours(2)->toDateTimeString(),
            'max_capacity' => 100
        ];

        $response = $this->postJson('/api/events', $eventData);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['start_time']);
    }

    public function test_can_list_upcoming_events()
    {
        Event::factory()->count(3)->create([
            'start_time' => Carbon::now()->addDays(1)
        ]);

        Event::factory()->create([
            'start_time' => Carbon::now()->subDays(1)
        ]);

        $response = $this->getJson('/api/events');

        $response->assertStatus(200)
            ->assertJsonCount(3, 'data');
    }

    public function test_can_register_attendee()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->addDays(1),
            'max_capacity' => 10
        ]);

        $attendeeData = [
            'name' => 'John Doe',
            'email' => 'john@example.com'
        ];

        $response = $this->postJson("/api/events/{$event->id}/register", $attendeeData);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Successfully registered for the event'
            ]);

        $this->assertDatabaseHas('attendees', [
            'event_id' => $event->id,
            'name' => 'John Doe',
            'email' => 'john@example.com'
        ]);
    }

    public function test_cannot_register_duplicate_email()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->addDays(1),
            'max_capacity' => 10
        ]);

        Attendee::factory()->create([
            'event_id' => $event->id,
            'email' => 'john@example.com'
        ]);

        $attendeeData = [
            'name' => 'John Smith',
            'email' => 'john@example.com'
        ];

        $response = $this->postJson("/api/events/{$event->id}/register", $attendeeData);

        $response->assertStatus(409)
            ->assertJson([
                'success' => false,
                'message' => 'Email already registered for this event'
            ]);
    }

    public function test_cannot_register_when_event_is_full()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->addDays(1),
            'max_capacity' => 2
        ]);

        Attendee::factory()->count(2)->create([
            'event_id' => $event->id
        ]);

        $attendeeData = [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com'
        ];

        $response = $this->postJson("/api/events/{$event->id}/register", $attendeeData);

        $response->assertStatus(400)
            ->assertJson([
                'success' => false,
                'message' => 'Event is at maximum capacity'
            ]);
    }

    public function test_can_get_event_attendees_with_pagination()
    {
        $event = Event::factory()->create([
            'start_time' => Carbon::now()->addDays(1)
        ]);

        Attendee::factory()->count(15)->create([
            'event_id' => $event->id
        ]);

        $response = $this->getJson("/api/events/{$event->id}/attendees?per_page=10");

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'current_page',
                    'data',
                    'total',
                    'per_page',
                    'last_page'
                ]
            ])
            ->assertJsonPath('data.per_page', 10)
            ->assertJsonPath('data.total', 15);
    }

    public function test_timezone_conversion_works()
    {
        $event = Event::factory()->create([
            'start_time' => '2024-01-15 10:00:00',
            'timezone' => 'UTC'
        ]);

        $response = $this->withHeaders([
            'X-Timezone' => 'America/New_York'
        ])->getJson("/api/events/{$event->id}");

        $response->assertStatus(200);
        
        $data = $response->json('data');
        $this->assertArrayHasKey('start_time_display', $data);
    }
}