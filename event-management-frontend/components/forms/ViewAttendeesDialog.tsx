"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { eventApi } from "@/lib/api";
import { Event, Attendee, PaginatedResponse } from "@/types/event";
import { ChevronLeft, ChevronRight, Mail, User } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: Event;
}

export default function ViewAttendeesDialog({ open, onOpenChange, event }: Props) {
  const [attendees, setAttendees] = useState<PaginatedResponse<Attendee> | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const fetchAttendees = async (page: number = 1) => {
    try {
      setLoading(true);
      const response = await eventApi.getAttendees(event.id, page, 10);
      setAttendees(response.data);
      setCurrentPage(page);
    } catch (error) {
      console.error("Failed to fetch attendees:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchAttendees(1);
    }
  }, [open, event.id]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Event Attendees</DialogTitle>
          <DialogDescription>
            {event.name} - {event.current_attendees_count} registered attendees
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-12 bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : attendees && attendees.data.length > 0 ? (
            <>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {attendees.data.map((attendee) => (
                  <div
                    key={attendee.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{attendee.name}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {attendee.email}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {attendees.last_page > 1 && (
                <div className="flex items-center justify-between pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    Showing {attendees.from} to {attendees.to} of {attendees.total} attendees
                  </p>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fetchAttendees(currentPage - 1)}
                      disabled={!attendees.prev_page_url}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fetchAttendees(currentPage + 1)}
                      disabled={!attendees.next_page_url}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-center py-8 text-muted-foreground">
              No attendees registered yet
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}