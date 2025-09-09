export interface Event {
  id: number;
  name: string;
  location: string;
  event_date: string;
  max_capacity: number;
  current_attendees_count: number;
  is_full: boolean;
  is_upcoming: boolean;
  attendees_count?: number;
}

export interface Attendee {
  id: number;
  event_id: number;
  name: string;
  email: string;
}

export interface CreateEventData {
  name: string;
  location: string;
  event_date: string;
  max_capacity: number;
}

export interface RegisterAttendeeData {
  name: string;
  email: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  current_page: number;
  data: T[];
  first_page_url: string;
  from: number;
  last_page: number;
  last_page_url: string;
  links: any[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number;
  total: number;
}