const fs = require('node:fs');
const path = require('node:path');

const DB_PATH = path.resolve(__dirname, '..', 'data', 'store.json');

function ensureStore() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ attendees: [], events: [] }, null, 2));
  }
}

function loadStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveStore(store) {
  fs.writeFileSync(DB_PATH, JSON.stringify(store, null, 2));
}

function nextId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function addAttendee(attendee) {
  const store = loadStore();
  const isc2Number = attendee.isc2Number.trim();
  const existing = store.attendees.find((row) => row.isc2Number.toLowerCase() === isc2Number.toLowerCase());
  if (existing) {
    return { attendee: existing, alreadyExisted: true };
  }

  const newAttendee = {
    id: nextId('attendee'),
    firstName: attendee.firstName.trim(),
    lastName: attendee.lastName.trim(),
    isc2Number,
  };

  store.attendees.push(newAttendee);
  saveStore(store);
  return { attendee: newAttendee, alreadyExisted: false };
}

function addEvent(event) {
  const store = loadStore();
  const newEvent = {
    id: nextId('event'),
    name: `${event.name ?? ''}`.trim(),
    group: event.group,
    credits: Number(event.credits),
    description: event.description.trim(),
    attendeeIds: [],
    createdAt: new Date().toISOString(),
  };

  store.events.push(newEvent);
  saveStore(store);
  return newEvent;
}

function addCheckins(eventId, attendeeIds) {
  const store = loadStore();
  const event = store.events.find((row) => row.id === eventId);
  if (!event) {
    return null;
  }

  for (const id of attendeeIds) {
    if (!event.attendeeIds.includes(id)) {
      event.attendeeIds.push(id);
    }
  }

  saveStore(store);
  return event;
}

function getStore() {
  return loadStore();
}

module.exports = {
  DB_PATH,
  addAttendee,
  addCheckins,
  addEvent,
  getStore,
};
