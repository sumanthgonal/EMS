<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\EventController;

Route::prefix('events')->group(function () {
    Route::post('/', [EventController::class, 'store']);
    Route::get('/', [EventController::class, 'index']);
    Route::get('/{event}', [EventController::class, 'show']);
    Route::post('/{event}/register', [EventController::class, 'registerAttendee']);
    Route::get('/{event}/attendees', [EventController::class, 'getAttendees']);
});