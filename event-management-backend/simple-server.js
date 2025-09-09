const http = require('http');
const url = require('url');

// In-memory data
let events = [
  {
    id: 1,
    name: "Tech Conference 2025",
    location: "Mumbai Convention Center",
    event_date: "2025-01-15",
    max_capacity: 100,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 2,
    name: "Web Development Workshop",
    location: "Bangalore Tech Park",
    event_date: "2025-01-20",
    max_capacity: 50,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

let attendees = [];
let nextEventId = 3;
let nextAttendeeId = 1;

function corsHeaders(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Timezone');
  res.setHeader('Content-Type', 'application/json');
}

function sendJSON(res, statusCode, data) {
  corsHeaders(res);
  res.statusCode = statusCode;
  res.end(JSON.stringify(data));
}

function getBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const path = parsedUrl.pathname;
  const method = req.method;
  
  console.log(`\n=== ${method} ${path} ===`);
  
  // Handle CORS preflight
  if (method === 'OPTIONS') {
    corsHeaders(res);
    res.statusCode = 200;
    res.end();
    return;
  }
  
  try {
    // GET /api/events - List events
    if (method === 'GET' && path === '/api/events') {
      console.log('Listing events...');
      const eventsWithCounts = events.map(event => ({
        ...event,
        current_attendees_count: attendees.filter(a => a.event_id === event.id).length,
        is_full: attendees.filter(a => a.event_id === event.id).length >= event.max_capacity,
        is_upcoming: true
      }));
      sendJSON(res, 200, { success: true, data: eventsWithCounts });
      return;
    }
    
    // POST /api/events - Create event
    if (method === 'POST' && path === '/api/events') {
      console.log('Creating event...');
      const body = await getBody(req);
      console.log('Event data:', body);
      
      if (!body.name || !body.location || !body.event_date || !body.max_capacity) {
        sendJSON(res, 422, { success: false, message: 'Missing required fields' });
        return;
      }
      
      const newEvent = {
        id: nextEventId++,
        name: body.name,
        location: body.location,
        event_date: body.event_date,
        max_capacity: parseInt(body.max_capacity),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        current_attendees_count: 0,
        is_full: false,
        is_upcoming: true
      };
      
      events.push(newEvent);
      console.log('Created event:', newEvent);
      sendJSON(res, 201, { success: true, message: 'Event created successfully', data: newEvent });
      return;
    }
    
    // POST /api/events/{id}/register - Register attendee
    const registerMatch = path.match(/^\/api\/events\/(\d+)\/register$/);
    if (method === 'POST' && registerMatch) {
      const eventId = parseInt(registerMatch[1]);
      console.log(`Registering attendee for event ID: ${eventId}`);
      
      const body = await getBody(req);
      console.log('Attendee data:', body);
      
      // Find event
      const event = events.find(e => e.id === eventId);
      console.log('Found event:', event ? event.name : 'NOT FOUND');
      
      if (!event) {
        sendJSON(res, 404, { success: false, message: 'Event not found' });
        return;
      }
      
      if (!body.name || !body.email) {
        sendJSON(res, 422, { success: false, message: 'Name and email are required' });
        return;
      }
      
      // Check for duplicate email
      const existing = attendees.find(a => a.event_id === eventId && a.email === body.email);
      if (existing) {
        sendJSON(res, 409, { success: false, message: 'Email already registered for this event' });
        return;
      }
      
      // Check capacity
      const currentCount = attendees.filter(a => a.event_id === eventId).length;
      if (currentCount >= event.max_capacity) {
        sendJSON(res, 400, { success: false, message: 'Event is at maximum capacity' });
        return;
      }
      
      // Create attendee
      const newAttendee = {
        id: nextAttendeeId++,
        event_id: eventId,
        name: body.name,
        email: body.email,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      attendees.push(newAttendee);
      console.log('Created attendee:', newAttendee);
      sendJSON(res, 201, { success: true, message: 'Successfully registered for the event', data: newAttendee });
      return;
    }
    
    // GET /api/events/{id}/attendees - Get attendees
    const attendeesMatch = path.match(/^\/api\/events\/(\d+)\/attendees$/);
    if (method === 'GET' && attendeesMatch) {
      const eventId = parseInt(attendeesMatch[1]);
      console.log(`Getting attendees for event ID: ${eventId}`);
      
      const page = parseInt(parsedUrl.query.page) || 1;
      const perPage = parseInt(parsedUrl.query.per_page) || 10;
      const offset = (page - 1) * perPage;
      
      const eventAttendees = attendees
        .filter(a => a.event_id === eventId)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      
      const total = eventAttendees.length;
      const paginatedAttendees = eventAttendees.slice(offset, offset + perPage);
      const lastPage = Math.ceil(total / perPage);
      
      const result = {
        current_page: page,
        data: paginatedAttendees,
        first_page_url: `http://localhost:8000/api/events/${eventId}/attendees?page=1`,
        from: offset + 1,
        last_page: lastPage,
        last_page_url: `http://localhost:8000/api/events/${eventId}/attendees?page=${lastPage}`,
        next_page_url: page < lastPage ? `http://localhost:8000/api/events/${eventId}/attendees?page=${page + 1}` : null,
        path: `http://localhost:8000/api/events/${eventId}/attendees`,
        per_page: perPage,
        prev_page_url: page > 1 ? `http://localhost:8000/api/events/${eventId}/attendees?page=${page - 1}` : null,
        to: Math.min(offset + perPage, total),
        total: total
      };
      
      sendJSON(res, 200, { success: true, data: result });
      return;
    }
    
    // GET /api/events/{id} - Get single event
    const eventMatch = path.match(/^\/api\/events\/(\d+)$/);
    if (method === 'GET' && eventMatch) {
      const eventId = parseInt(eventMatch[1]);
      console.log(`Getting event ID: ${eventId}`);
      
      const event = events.find(e => e.id === eventId);
      if (!event) {
        sendJSON(res, 404, { success: false, message: 'Event not found' });
        return;
      }
      
      const eventWithCounts = {
        ...event,
        current_attendees_count: attendees.filter(a => a.event_id === eventId).length,
        is_full: attendees.filter(a => a.event_id === eventId).length >= event.max_capacity,
        is_upcoming: true
      };
      
      sendJSON(res, 200, { success: true, data: eventWithCounts });
      return;
    }
    
    // Default 404
    console.log('No route matched');
    sendJSON(res, 404, { success: false, message: 'Endpoint not found' });
    
  } catch (error) {
    console.error('Server error:', error);
    sendJSON(res, 500, { success: false, message: 'Server error: ' + error.message });
  }
});

server.listen(8000, () => {
  console.log('🚀 Simple Event Management API Server running on http://localhost:8000');
  console.log('📝 Available events:');
  events.forEach(event => {
    console.log(`   - ID ${event.id}: ${event.name}`);
  });
  console.log('');
});

process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server...');
  process.exit(0);
});