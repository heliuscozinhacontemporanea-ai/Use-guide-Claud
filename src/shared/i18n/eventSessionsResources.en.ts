import type { EventSessionsTranslation } from './eventSessionsResources';

export const eventSessionsEn: EventSessionsTranslation = {
  loading: 'Loading the event dates…',
  loadError: 'Could not load this event’s dates. Close and reopen the editor before saving.',
  title: 'Event dates',
  add: 'Add date',
  session: 'Date {{n}}',
  remove: 'Remove {{session}}',
  locked:
    'Has sales or courtesy tickets: cancel or postpone it from the date sheet, on the event page.',
  startsAt: 'Start',
  endsAt: 'End',
  capacity: 'Maximum capacity',
  salesEndsAt: 'App sales until',
  salesEndsHint:
    'We suggest 2 h before the start. After that time, the offline entrance list can be prepared.',
  lotDates: {
    button: 'Sale dates',
    buttonAria: 'Sale dates for tier {{name}}',
    title: 'Sale dates · {{name}}',
    hint: 'Time at the event location. With no start, the tier sells right away; with no end, it sells until sales close for the date.',
    startsAt: 'Sales start',
    endsAt: 'Sales end',
    clear: 'Clear',
    save: 'Save dates',
    saving: 'Saving…',
    saved: 'Tier sale dates updated.',
    orderError: 'Sales must end after they start.',
    saveError: 'Could not save the dates. Try again.',
    summary: 'Sales: {{from}} to {{to}}',
    startsOn: '{{when}}',
    endsOn: '{{when}}',
    fromNow: 'right away',
    untilSession: 'the end of sales for the date',
  },
  validation: {
    none: 'Add at least one date to the event.',
    missingTimes: 'Enter the start and end of date {{n}}.',
    endBeforeStart: 'Date {{n}} must end after it starts.',
    capacity: 'Date {{n}} needs a capacity of at least 1 person.',
  },
};
