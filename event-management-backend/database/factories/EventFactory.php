<?php

namespace Database\Factories;

use App\Models\Event;
use Illuminate\Database\Eloquent\Factories\Factory;
use Carbon\Carbon;

class EventFactory extends Factory
{
    protected $model = Event::class;

    public function definition(): array
    {
        $startTime = $this->faker->dateTimeBetween('+1 day', '+30 days');
        $endTime = Carbon::instance($startTime)->addHours($this->faker->numberBetween(1, 4));

        return [
            'name' => $this->faker->sentence(3),
            'location' => $this->faker->city() . ', ' . $this->faker->country(),
            'start_time' => $startTime,
            'end_time' => $endTime,
            'max_capacity' => $this->faker->numberBetween(10, 200),
            'timezone' => $this->faker->randomElement(['Asia/Kolkata', 'UTC', 'America/New_York', 'Europe/London'])
        ];
    }
}