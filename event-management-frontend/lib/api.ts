import { 
  Event, 
  CreateEventData, 
  RegisterAttendeeData, 
  Attendee, 
  ApiResponse,
  PaginatedResponse 
} from '@/types/event';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const eventApi = {
  async createEvent(data: CreateEventData): Promise<ApiResponse<Event>> {
    const response = await fetch(`${API_URL}/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create event');
    }

    return response.json();
  },

  async getEvents(timezone?: string): Promise<ApiResponse<Event[]>> {
    const headers: HeadersInit = {};
    if (timezone) {
      headers['X-Timezone'] = timezone;
    }

    const response = await fetch(`${API_URL}/events`, { headers });

    if (!response.ok) {
      throw new Error('Failed to fetch events');
    }

    return response.json();
  },

  async getEvent(id: number, timezone?: string): Promise<ApiResponse<Event>> {
    const headers: HeadersInit = {};
    if (timezone) {
      headers['X-Timezone'] = timezone;
    }

    const response = await fetch(`${API_URL}/events/${id}`, { headers });

    if (!response.ok) {
      throw new Error('Failed to fetch event');
    }

    return response.json();
  },

  async registerAttendee(eventId: number, data: RegisterAttendeeData): Promise<ApiResponse<Attendee>> {
    const response = await fetch(`${API_URL}/events/${eventId}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Failed to register attendee');
    }

    return result;
  },

  async getAttendees(eventId: number, page: number = 1, perPage: number = 10): Promise<ApiResponse<PaginatedResponse<Attendee>>> {
    const response = await fetch(
      `${API_URL}/events/${eventId}/attendees?page=${page}&per_page=${perPage}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch attendees');
    }

    return response.json();
  },
};