"use client";

import { useState, useEffect } from "react";
import { Event } from "@/types/event";
import { eventApi } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Calendar, MapPin, Users } from "lucide-react";
import { format } from "date-fns";
import CreateEventDialog from "@/components/forms/CreateEventDialog";
import RegisterAttendeeDialog from "@/components/forms/RegisterAttendeeDialog";
import ViewAttendeesDialog from "@/components/forms/ViewAttendeesDialog";

export default function Home() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showRegisterDialog, setShowRegisterDialog] = useState(false);
  const [showAttendeesDialog, setShowAttendeesDialog] = useState(false);
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await eventApi.getEvents(userTimezone);
      setEvents(response.data);
    } catch (error) {
      console.error("Failed to fetch events:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleEventCreated = () => {
    fetchEvents();
    setShowCreateDialog(false);
  };

  const handleAttendeeRegistered = () => {
    fetchEvents();
    setShowRegisterDialog(false);
  };

  const formatEventDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "MMM dd, yyyy");
    } catch {
      return dateString;
    }
  };


  return (
    <>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Upcoming Events</h2>
          <p className="text-muted-foreground">
            Discover and join exciting events happening around you
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          Create Event
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-lg text-muted-foreground">No upcoming events found</p>
          <Button className="mt-4" onClick={() => setShowCreateDialog(true)}>
            Create your first event
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => (
            <Card key={event.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{event.name}</CardTitle>
                <CardDescription className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {event.location}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{formatEventDate(event.event_date)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {event.current_attendees_count} / {event.max_capacity} attendees
                  </span>
                  {event.is_full && (
                    <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-full">
                      Full
                    </span>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedEvent(event);
                    setShowRegisterDialog(true);
                  }}
                  disabled={event.is_full || !event.is_upcoming}
                >
                  Register
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedEvent(event);
                    setShowAttendeesDialog(true);
                  }}
                >
                  View Attendees
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <CreateEventDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={handleEventCreated}
      />

      {selectedEvent && (
        <>
          <RegisterAttendeeDialog
            open={showRegisterDialog}
            onOpenChange={setShowRegisterDialog}
            event={selectedEvent}
            onSuccess={handleAttendeeRegistered}
          />

          <ViewAttendeesDialog
            open={showAttendeesDialog}
            onOpenChange={setShowAttendeesDialog}
            event={selectedEvent}
          />
        </>
      )}
    </>
  );
}