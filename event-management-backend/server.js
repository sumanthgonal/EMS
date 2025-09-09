const http = require('http');
const url = require('url');
const querystring = require('querystring');
const fs = require('fs');
const path = require('path');

// Simple in-memory database (you could use SQLite with better-sqlite3 if needed)
let events = [];
let attendees = [];
let nextEventId = 1;
let nextAttendeeId = 1;

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': 'http://localhost:3000',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Timezone',
  'Content-Type': 'application/json'
};

// Helper functions
function sendResponse(res, statusCode, data) {
  res.writeHead(statusCode, corsHeaders);
  res.end(JSON.stringify(data));
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        resolve({});
      }
    });
  });
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isUpcoming(startTime) {
  return new Date(startTime) > new Date();
}

function getAttendeeCount(eventId) {
  return attendees.filter(a => a.event_id === eventId).length;
}

// Create server
const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url);
  let pathname = parsedUrl.pathname;
  
  // Handle both /api/events and /events patterns
  if (pathname.startsWith('/api')) {
    pathname = pathname.substring(4); // Remove /api prefix
  }
  const method = req.method;
  const query = querystring.parse(parsedUrl.query);

  // Handle preflight requests
  if (method === 'OPTIONS') {
    sendResponse(res, 200, {});
    return;
  }

  console.log(`${method} ${pathname}`);
  console.log('Full URL:', req.url);
  console.log('Available events:', events.map(e => ({ id: e.id, name: e.name })));
  
  try {
    switch (true) {
      // POST /events - Create event
      case method === 'POST' && pathname === '/events':
        const eventData = await parseBody(req);
        
        // Validate input
        const errors = {};
        if (!eventData.name) errors.name = 'Event name is required';
        if (!eventData.location) errors.location = 'Location is required';
        if (!eventData.start_time) errors.start_time = 'Start time is required';
        if (!eventData.end_time) errors.end_time = 'End time is required';
        if (!eventData.max_capacity || eventData.max_capacity < 1) {
          errors.max_capacity = 'Valid capacity required';
        }
        
        if (Object.keys(errors).length > 0) {
          sendResponse(res, 422, { success: false, errors });
          return;
        }
        
        // Check if start time is in the future
        if (!isUpcoming(eventData.start_time)) {
          sendResponse(res, 422, { 
            success: false, 
            message: 'Start time must be in the future' 
          });
          return;
        }
        
        const newEvent = {
          id: nextEventId++,
          name: eventData.name,
          location: eventData.location,
          start_time: eventData.start_time,
          end_time: eventData.end_time,
          max_capacity: parseInt(eventData.max_capacity),
          timezone: eventData.timezone || 'Asia/Kolkata',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          current_attendees_count: 0,
          is_full: false,
          is_upcoming: isUpcoming(eventData.start_time)
        };
        
        events.push(newEvent);
        
        sendResponse(res, 201, {
          success: true,
          message: 'Event created successfully',
          data: newEvent
        });
        break;
        
      // GET /events - List events
      case method === 'GET' && pathname === '/events':
        const upcomingEvents = events
          .filter(event => isUpcoming(event.start_time))
          .map(event => ({
            ...event,
            current_attendees_count: getAttendeeCount(event.id),
            is_full: getAttendeeCount(event.id) >= event.max_capacity,
            is_upcoming: isUpcoming(event.start_time)
          }))
          .sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
        
        sendResponse(res, 200, { success: true, data: upcomingEvents });
        break;
        
      // POST /events/{id}/register - Register attendee
      case method === 'POST' && pathname.match(/^\/events\/(\d+)\/register$/):
        console.log('Register endpoint matched!');
        const eventId = parseInt(pathname.match(/^\/events\/(\d+)\/register$/)[1]);
        console.log('Event ID from URL:', eventId);
        const attendeeData = await parseBody(req);
        
        // Validate input
        if (!attendeeData.name || !attendeeData.email) {
          sendResponse(res, 422, { 
            success: false, 
            message: 'Name and email are required' 
          });
          return;
        }
        
        if (!validateEmail(attendeeData.email)) {
          sendResponse(res, 422, { 
            success: false, 
            message: 'Invalid email format' 
          });
          return;
        }
        
        // Find event
        const event = events.find(e => e.id === eventId);
        if (!event) {
          sendResponse(res, 404, { success: false, message: 'Event not found' });
          return;
        }
        
        // Check if event is upcoming
        if (!isUpcoming(event.start_time)) {
          sendResponse(res, 400, { 
            success: false, 
            message: 'Cannot register for past events' 
          });
          return;
        }
        
        // Check for duplicate email
        const existingAttendee = attendees.find(
          a => a.event_id === eventId && a.email === attendeeData.email
        );
        if (existingAttendee) {
          sendResponse(res, 409, { 
            success: false, 
            message: 'Email already registered for this event' 
          });
          return;
        }
        
        // Check capacity
        const currentCount = getAttendeeCount(eventId);
        if (currentCount >= event.max_capacity) {
          sendResponse(res, 400, { 
            success: false, 
            message: 'Event is at maximum capacity' 
          });
          return;
        }
        
        // Create attendee
        const newAttendee = {
          id: nextAttendeeId++,
          event_id: eventId,
          name: attendeeData.name,
          email: attendeeData.email,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        
        attendees.push(newAttendee);
        
        sendResponse(res, 201, {
          success: true,
          message: 'Successfully registered for the event',
          data: newAttendee
        });
        break;
        
      // GET /events/{id}/attendees - Get attendees
      case method === 'GET' && pathname.match(/^\/events\/(\d+)\/attendees$/):
        const eventIdForAttendees = parseInt(pathname.match(/^\/events\/(\d+)\/attendees$/)[1]);
        const page = parseInt(query.page) || 1;
        const perPage = parseInt(query.per_page) || 10;
        const offset = (page - 1) * perPage;
        
        // Get event attendees
        const eventAttendees = attendees
          .filter(a => a.event_id === eventIdForAttendees)
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        
        const total = eventAttendees.length;
        const paginatedAttendees = eventAttendees.slice(offset, offset + perPage);
        const lastPage = Math.ceil(total / perPage);
        
        const paginationData = {
          current_page: page,
          data: paginatedAttendees,
          first_page_url: `http://localhost:8000/api/events/${eventIdForAttendees}/attendees?page=1`,
          from: offset + 1,
          last_page: lastPage,
          last_page_url: `http://localhost:8000/api/events/${eventIdForAttendees}/attendees?page=${lastPage}`,
          next_page_url: page < lastPage ? 
            `http://localhost:8000/api/events/${eventIdForAttendees}/attendees?page=${page + 1}` : null,
          path: `http://localhost:8000/api/events/${eventIdForAttendees}/attendees`,
          per_page: perPage,
          prev_page_url: page > 1 ? 
            `http://localhost:8000/api/events/${eventIdForAttendees}/attendees?page=${page - 1}` : null,
          to: Math.min(offset + perPage, total),
          total: total
        };
        
        sendResponse(res, 200, { success: true, data: paginationData });
        break;
        
      // GET /events/{id} - Get event details
      case method === 'GET' && pathname.match(/^\/events\/(\d+)$/):
        const singleEventId = parseInt(pathname.match(/^\/events\/(\d+)$/)[1]);
        const singleEvent = events.find(e => e.id === singleEventId);
        
        if (!singleEvent) {
          sendResponse(res, 404, { success: false, message: 'Event not found' });
          return;
        }
        
        const eventWithCounts = {
          ...singleEvent,
          current_attendees_count: getAttendeeCount(singleEvent.id),
          is_full: getAttendeeCount(singleEvent.id) >= singleEvent.max_capacity,
          is_upcoming: isUpcoming(singleEvent.start_time)
        };
        
        sendResponse(res, 200, { success: true, data: eventWithCounts });
        break;
        
      default:
        sendResponse(res, 404, { success: false, message: 'Endpoint not found' });
        break;
    }
    
  } catch (error) {
    console.error('Server error:', error);
    sendResponse(res, 500, { 
      success: false, 
      message: 'Server error: ' + error.message 
    });
  }
});

// Add some sample data for testing
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
tomorrow.setHours(10, 0, 0, 0);

const nextWeek = new Date();
nextWeek.setDate(nextWeek.getDate() + 7);
nextWeek.setHours(14, 0, 0, 0);

events.push({
  id: nextEventId++,
  name: "Tech Conference 2024",
  location: "Mumbai Convention Center",
  start_time: tomorrow.toISOString(),
  end_time: new Date(tomorrow.getTime() + 8 * 60 * 60 * 1000).toISOString(), // +8 hours
  max_capacity: 100,
  timezone: "Asia/Kolkata",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  current_attendees_count: 0,
  is_full: false,
  is_upcoming: true
});

events.push({
  id: nextEventId++,
  name: "Web Development Workshop",
  location: "Bangalore Tech Park",
  start_time: nextWeek.toISOString(),
  end_time: new Date(nextWeek.getTime() + 3 * 60 * 60 * 1000).toISOString(), // +3 hours
  max_capacity: 50,
  timezone: "Asia/Kolkata",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  current_attendees_count: 0,
  is_full: false,
  is_upcoming: true
});

const PORT = 8000;
server.listen(PORT, () => {
  console.log(`🚀 Event Management API Server running on http://localhost:${PORT}`);
  console.log(`📊 Sample events loaded for testing`);
  console.log(`🔗 Frontend should connect to http://localhost:${PORT}/api`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down server gracefully...');
  process.exit(0);
});