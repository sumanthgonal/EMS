# Event Management System

A full-stack event management application built with Node.js (Backend) and Next.js with Shadcn UI (Frontend). Users can create events, register attendees, and view attendee lists with pagination support.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Modern web browser

### Backend Setup

1. Navigate to the backend directory:
```bash
cd event-management-backend
```

2. Start the Node.js server:
```bash
node simple-server.js
```

The backend API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd event-management-frontend
```

2. Install dependencies:
```bash
npm install
# or if you face dependency issues
npm install --legacy-peer-deps
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## ✨ Features

### Core Functionality
- **Event Creation**: Create events with name, location, date, and maximum capacity
- **Event Listing**: View all upcoming events in a card layout
- **Attendee Registration**: Register for events with name and email
- **Duplicate Prevention**: Prevents duplicate email registrations for the same event
- **Capacity Management**: Prevents overbooking beyond maximum capacity
- **Attendee Viewing**: View list of registered attendees for each event
- **Pagination**: Attendee lists are paginated (10 per page)

### User Experience
- **Modern UI**: Clean, responsive design with Shadcn UI components
- **Date Selection**: Interactive date picker for event dates
- **Real-time Updates**: UI updates immediately after actions
- **Loading States**: Skeleton loaders during data fetching
- **Error Handling**: User-friendly error messages
- **Validation**: Form validation with meaningful error messages

## 🏗️ Architecture

### Backend (Node.js)
- Pure Node.js server (no framework dependencies)
- In-memory data storage
- RESTful API endpoints
- CORS enabled for frontend integration
- Request validation and error handling

### Frontend (Next.js)
- Next.js 14 with App Router
- TypeScript for type safety
- Shadcn UI component library
- Tailwind CSS for styling
- React Hook Form with Zod validation
- date-fns for date formatting

## 📡 API Endpoints

### Base URL
```
http://localhost:8000/api
```

### Endpoints

#### 1. Create Event
**POST** `/events`

Request Body:
```json
{
  "name": "Tech Conference 2025",
  "location": "Mumbai Convention Center",
  "event_date": "2025-01-15",
  "max_capacity": 100
}
```

Response (201 Created):
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "name": "Tech Conference 2025",
    "location": "Mumbai Convention Center",
    "event_date": "2025-01-15",
    "max_capacity": 100,
    "current_attendees_count": 0,
    "is_full": false,
    "is_upcoming": true
  }
}
```

#### 2. List Events
**GET** `/events`

Response (200 OK):
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Tech Conference 2025",
      "location": "Mumbai Convention Center",
      "event_date": "2025-01-15",
      "max_capacity": 100,
      "current_attendees_count": 5,
      "is_full": false,
      "is_upcoming": true
    }
  ]
}
```

#### 3. Register Attendee
**POST** `/events/{event_id}/register`

Request Body:
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com"
}
```

Response (201 Created):
```json
{
  "success": true,
  "message": "Successfully registered for the event",
  "data": {
    "id": 1,
    "event_id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com"
  }
}
```

Error Responses:
- 400: Event is at maximum capacity
- 409: Email already registered for this event
- 404: Event not found

#### 4. Get Event Attendees
**GET** `/events/{event_id}/attendees?page=1&per_page=10`

Response (200 OK):
```json
{
  "success": true,
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "event_id": 1,
        "name": "John Doe",
        "email": "john.doe@example.com"
      }
    ],
    "from": 1,
    "to": 1,
    "total": 1,
    "per_page": 10,
    "last_page": 1,
    "next_page_url": null,
    "prev_page_url": null
  }
}
```

#### 5. Get Single Event
**GET** `/events/{event_id}`

Response (200 OK):
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Tech Conference 2025",
    "location": "Mumbai Convention Center",
    "event_date": "2025-01-15",
    "max_capacity": 100,
    "current_attendees_count": 5,
    "is_full": false,
    "is_upcoming": true
  }
}
```

## 🧪 Testing the API

### Using cURL

Create an event:
```bash
curl -X POST http://localhost:8000/api/events \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Developer Meetup",
    "location": "Tech Hub, Bangalore",
    "event_date": "2025-02-01",
    "max_capacity": 50
  }'
```

List events:
```bash
curl http://localhost:8000/api/events
```

Register an attendee:
```bash
curl -X POST http://localhost:8000/api/events/1/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Smith",
    "email": "jane.smith@example.com"
  }'
```

Get attendees:
```bash
curl http://localhost:8000/api/events/1/attendees?page=1&per_page=10
```

## 📁 Project Structure

```
event-management-system/
├── event-management-backend/
│   ├── simple-server.js       # Main server file
│   ├── server.js              # Alternative server (with date validation)
│   ├── server.php             # PHP version (if PHP available)
│   └── package.json           # Backend package config
│
└── event-management-frontend/
    ├── app/
    │   ├── layout.tsx         # Root layout
    │   ├── page.tsx          # Main page with event listing
    │   └── globals.css       # Global styles
    ├── components/
    │   ├── ui/               # Shadcn UI components
    │   └── forms/
    │       ├── CreateEventDialog.tsx
    │       ├── RegisterAttendeeDialog.tsx
    │       └── ViewAttendeesDialog.tsx
    ├── lib/
    │   ├── api.ts           # API client
    │   └── utils.ts         # Utility functions
    ├── types/
    │   └── event.ts         # TypeScript interfaces
    └── package.json         # Frontend dependencies
```

## 🎯 Key Features Implementation

### Event Management
- Events are stored in memory (resets on server restart)
- Each event has a unique ID, name, location, date, and capacity
- Events display current attendee count and availability status

### Registration Logic
- Validates email format
- Prevents duplicate registrations (same email for same event)
- Checks capacity before allowing registration
- Shows appropriate error messages

### Pagination
- Attendee lists paginated at 10 per page
- Previous/Next navigation buttons
- Shows "X to Y of Z attendees" information

### Data Validation
- Frontend: React Hook Form with Zod schemas
- Backend: Request validation before processing
- Date picker prevents selecting past dates
- Capacity must be positive integer

## 🛠️ Technologies Used

### Backend
- **Node.js**: JavaScript runtime
- **HTTP Module**: Native Node.js HTTP server
- **No external dependencies**: Pure Node.js implementation

### Frontend
- **Next.js 14**: React framework
- **TypeScript**: Type safety
- **Tailwind CSS**: Utility-first CSS
- **Shadcn UI**: Component library
- **React Hook Form**: Form handling
- **Zod**: Schema validation
- **date-fns**: Date formatting
- **Lucide React**: Icons

## 📝 Sample Data

The server starts with 2 sample events:
1. Tech Conference 2025 - Mumbai (Jan 15, 2025)
2. Web Development Workshop - Bangalore (Jan 20, 2025)

## ⚠️ Important Notes

1. **Data Persistence**: Data is stored in memory and will be lost when the server restarts
2. **Port Configuration**: Backend runs on port 8000, Frontend on port 3000
3. **CORS**: Backend is configured to accept requests from any origin
4. **Date Format**: Dates are in YYYY-MM-DD format
5. **Validation**: Past dates cannot be selected for new events

## 🔧 Troubleshooting

### npm install fails
```bash
npm install --legacy-peer-deps
```

### Port already in use
- Change the port in the server file
- Or kill the process using the port

### CORS errors
- Ensure the backend server is running
- Check that you're accessing the frontend via http://localhost:3000

## 📈 Future Enhancements

- Add database persistence (SQLite/PostgreSQL)
- User authentication and authorization
- Event editing and deletion
- Email notifications for attendees
- Export attendee list to CSV
- Search and filter functionality
- Event categories/tags
- Recurring events
- Waitlist functionality
- Payment integration for paid events

## 📄 License

This project is open source and available for educational purposes.

## 🤝 Contributing

Feel free to fork this project and submit pull requests for any improvements.

## 📧 Support

For questions or issues, please create an issue in the GitHub repository.

---

Built with ❤️ for educational purposes