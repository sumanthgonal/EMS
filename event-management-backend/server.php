<?php

// Simple PHP server for Event Management API
// Run with: php -S localhost:8000 server.php

// Enable CORS for frontend
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Timezone');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database setup
$dbFile = __DIR__ . '/database/database.sqlite';
if (!file_exists($dbFile)) {
    file_put_contents($dbFile, '');
}

try {
    $pdo = new PDO('sqlite:' . $dbFile);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Create tables if they don't exist
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            location TEXT NOT NULL,
            start_time TEXT NOT NULL,
            end_time TEXT NOT NULL,
            max_capacity INTEGER NOT NULL,
            timezone TEXT DEFAULT 'Asia/Kolkata',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    ");
    
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS attendees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
            UNIQUE(event_id, email)
        )
    ");
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
    exit();
}

// Router
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];

// Remove /api prefix if present
if (strpos($uri, '/api') === 0) {
    $uri = substr($uri, 4);
}

header('Content-Type: application/json');

try {
    switch (true) {
        // POST /events - Create event
        case $method === 'POST' && $uri === '/events':
            $input = json_decode(file_get_contents('php://input'), true);
            
            // Validate input
            $errors = [];
            if (empty($input['name'])) $errors['name'] = 'Event name is required';
            if (empty($input['location'])) $errors['location'] = 'Location is required';
            if (empty($input['start_time'])) $errors['start_time'] = 'Start time is required';
            if (empty($input['end_time'])) $errors['end_time'] = 'End time is required';
            if (empty($input['max_capacity']) || $input['max_capacity'] < 1) $errors['max_capacity'] = 'Valid capacity required';
            
            if (!empty($errors)) {
                http_response_code(422);
                echo json_encode(['success' => false, 'errors' => $errors]);
                break;
            }
            
            // Check if start time is in the future
            if (strtotime($input['start_time']) <= time()) {
                http_response_code(422);
                echo json_encode(['success' => false, 'message' => 'Start time must be in the future']);
                break;
            }
            
            $stmt = $pdo->prepare("
                INSERT INTO events (name, location, start_time, end_time, max_capacity, timezone) 
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $input['name'],
                $input['location'],
                $input['start_time'],
                $input['end_time'],
                $input['max_capacity'],
                $input['timezone'] ?? 'Asia/Kolkata'
            ]);
            
            $eventId = $pdo->lastInsertId();
            
            $event = $pdo->query("SELECT * FROM events WHERE id = $eventId")->fetch(PDO::FETCH_ASSOC);
            $event['current_attendees_count'] = 0;
            $event['is_full'] = false;
            $event['is_upcoming'] = strtotime($event['start_time']) > time();
            
            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Event created successfully',
                'data' => $event
            ]);
            break;
            
        // GET /events - List events
        case $method === 'GET' && $uri === '/events':
            $currentTime = date('Y-m-d H:i:s');
            
            $stmt = $pdo->prepare("
                SELECT e.*, COUNT(a.id) as current_attendees_count
                FROM events e 
                LEFT JOIN attendees a ON e.id = a.event_id 
                WHERE e.start_time > ? 
                GROUP BY e.id 
                ORDER BY e.start_time ASC
            ");
            
            $stmt->execute([$currentTime]);
            $events = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            foreach ($events as &$event) {
                $event['is_full'] = $event['current_attendees_count'] >= $event['max_capacity'];
                $event['is_upcoming'] = strtotime($event['start_time']) > time();
                $event['current_attendees_count'] = (int)$event['current_attendees_count'];
            }
            
            echo json_encode(['success' => true, 'data' => $events]);
            break;
            
        // POST /events/{id}/register - Register attendee
        case $method === 'POST' && preg_match('/^\/events\/(\d+)\/register$/', $uri, $matches):
            $eventId = $matches[1];
            $input = json_decode(file_get_contents('php://input'), true);
            
            // Validate input
            if (empty($input['name']) || empty($input['email'])) {
                http_response_code(422);
                echo json_encode(['success' => false, 'message' => 'Name and email are required']);
                break;
            }
            
            // Check if event exists and is upcoming
            $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ?");
            $stmt->execute([$eventId]);
            $event = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$event) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Event not found']);
                break;
            }
            
            if (strtotime($event['start_time']) <= time()) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Cannot register for past events']);
                break;
            }
            
            // Check if email already registered
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM attendees WHERE event_id = ? AND email = ?");
            $stmt->execute([$eventId, $input['email']]);
            if ($stmt->fetchColumn() > 0) {
                http_response_code(409);
                echo json_encode(['success' => false, 'message' => 'Email already registered for this event']);
                break;
            }
            
            // Check capacity
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM attendees WHERE event_id = ?");
            $stmt->execute([$eventId]);
            $currentCount = $stmt->fetchColumn();
            
            if ($currentCount >= $event['max_capacity']) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Event is at maximum capacity']);
                break;
            }
            
            // Register attendee
            $stmt = $pdo->prepare("INSERT INTO attendees (event_id, name, email) VALUES (?, ?, ?)");
            $stmt->execute([$eventId, $input['name'], $input['email']]);
            
            $attendeeId = $pdo->lastInsertId();
            $attendee = $pdo->query("SELECT * FROM attendees WHERE id = $attendeeId")->fetch(PDO::FETCH_ASSOC);
            
            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Successfully registered for the event',
                'data' => $attendee
            ]);
            break;
            
        // GET /events/{id}/attendees - Get attendees
        case $method === 'GET' && preg_match('/^\/events\/(\d+)\/attendees$/', $uri, $matches):
            $eventId = $matches[1];
            $page = $_GET['page'] ?? 1;
            $perPage = $_GET['per_page'] ?? 10;
            $offset = ($page - 1) * $perPage;
            
            // Get total count
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM attendees WHERE event_id = ?");
            $stmt->execute([$eventId]);
            $total = $stmt->fetchColumn();
            
            // Get attendees
            $stmt = $pdo->prepare("
                SELECT * FROM attendees 
                WHERE event_id = ? 
                ORDER BY created_at DESC 
                LIMIT ? OFFSET ?
            ");
            $stmt->execute([$eventId, $perPage, $offset]);
            $attendees = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $lastPage = ceil($total / $perPage);
            
            $data = [
                'current_page' => (int)$page,
                'data' => $attendees,
                'first_page_url' => "http://localhost:8000/api/events/$eventId/attendees?page=1",
                'from' => $offset + 1,
                'last_page' => $lastPage,
                'last_page_url' => "http://localhost:8000/api/events/$eventId/attendees?page=$lastPage",
                'next_page_url' => $page < $lastPage ? "http://localhost:8000/api/events/$eventId/attendees?page=" . ($page + 1) : null,
                'path' => "http://localhost:8000/api/events/$eventId/attendees",
                'per_page' => (int)$perPage,
                'prev_page_url' => $page > 1 ? "http://localhost:8000/api/events/$eventId/attendees?page=" . ($page - 1) : null,
                'to' => min($offset + $perPage, $total),
                'total' => (int)$total
            ];
            
            echo json_encode(['success' => true, 'data' => $data]);
            break;
            
        // GET /events/{id} - Get event details
        case $method === 'GET' && preg_match('/^\/events\/(\d+)$/', $uri, $matches):
            $eventId = $matches[1];
            
            $stmt = $pdo->prepare("
                SELECT e.*, COUNT(a.id) as current_attendees_count
                FROM events e 
                LEFT JOIN attendees a ON e.id = a.event_id 
                WHERE e.id = ?
                GROUP BY e.id
            ");
            $stmt->execute([$eventId]);
            $event = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$event) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Event not found']);
                break;
            }
            
            $event['is_full'] = $event['current_attendees_count'] >= $event['max_capacity'];
            $event['is_upcoming'] = strtotime($event['start_time']) > time();
            $event['current_attendees_count'] = (int)$event['current_attendees_count'];
            
            echo json_encode(['success' => true, 'data' => $event]);
            break;
            
        default:
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Endpoint not found']);
            break;
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}