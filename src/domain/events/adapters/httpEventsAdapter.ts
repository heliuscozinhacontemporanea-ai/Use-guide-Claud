import { readApiBody, readApiData } from '../../../shared/infrastructure/firebase/apiResponse';
import { firebaseApiFetch } from '../../../shared/infrastructure/firebase/firebaseApiFetch';
import type { EventsPort } from '../ports/eventsPort';
import type { CreateEventOccurrenceInput, EventListing, EventOccurrence } from '../types/event';

export class HttpEventsAdapter implements EventsPort {
  async getEventListingById(id: string): Promise<EventListing | null> {
    const response = await firebaseApiFetch(`/api/events/${encodeURIComponent(id)}`, {
      method: 'GET',
    });
    if (response.status === 404) return null;
    return readApiData<EventListing>(response);
  }

  async listEventOccurrences(eventListingId: string): Promise<EventOccurrence[]> {
    const response = await firebaseApiFetch(
      `/api/events/${encodeURIComponent(eventListingId)}/occurrences`,
      {
        method: 'GET',
      }
    );
    if (response.status === 404) return [];
    const occurrences = await readApiData<EventOccurrence[]>(response);
    return (occurrences || [])
      .filter((occ) => occ.status !== 'canceled')
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  }

  async createPartnerEventOccurrence(
    eventListingId: string,
    input: CreateEventOccurrenceInput
  ): Promise<EventOccurrence> {
    const response = await firebaseApiFetch(
      `/api/partners/events/${encodeURIComponent(eventListingId)}/occurrences`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      { requireAuth: true, requireAppCheck: true }
    );
    return readApiData<EventOccurrence>(response);
  }

  async updatePartnerEventOccurrence(
    eventListingId: string,
    occurrenceId: string,
    input: Partial<CreateEventOccurrenceInput>
  ): Promise<EventOccurrence> {
    const response = await firebaseApiFetch(
      `/api/partners/events/${encodeURIComponent(eventListingId)}/occurrences/${encodeURIComponent(occurrenceId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      },
      { requireAuth: true, requireAppCheck: true }
    );
    return readApiData<EventOccurrence>(response);
  }

  async cancelPartnerEventOccurrence(
    eventListingId: string,
    occurrenceId: string,
    reason: string
  ): Promise<void> {
    const response = await firebaseApiFetch(
      `/api/partners/events/${encodeURIComponent(eventListingId)}/occurrences/${encodeURIComponent(occurrenceId)}/cancel`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      },
      { requireAuth: true, requireAppCheck: true }
    );
    await readApiBody(response);
  }

  async postponePartnerEventOccurrence(
    eventListingId: string,
    occurrenceId: string,
    replacement: { startsAt: string; endsAt: string; reason: string }
  ): Promise<void> {
    const response = await firebaseApiFetch(
      `/api/partners/events/${encodeURIComponent(eventListingId)}/occurrences/${encodeURIComponent(occurrenceId)}/postpone`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(replacement),
      },
      { requireAuth: true, requireAppCheck: true }
    );
    await readApiBody(response);
  }

  async deletePartnerEventOccurrence(eventListingId: string, occurrenceId: string): Promise<void> {
    const response = await firebaseApiFetch(
      `/api/partners/events/${encodeURIComponent(eventListingId)}/occurrences/${encodeURIComponent(occurrenceId)}`,
      { method: 'DELETE' },
      { requireAuth: true, requireAppCheck: true }
    );
    await readApiBody(response);
  }
}
