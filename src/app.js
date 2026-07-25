const express = require('express');
const {
  addAttendee,
  addCheckins,
  addEvent,
  getStore,
} = require('./store');
const {
  validateAttendee,
  validateCredits,
  validateDescription,
  validateGroup,
} = require('./validation');

const app = express();
app.use(express.urlencoded({ extended: false }));

function escapeHtml(value) {
  return `${value ?? ''}`
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderPage({ activeEventId, message = '', error = '' }) {
  const store = getStore();
  const activeEvent = store.events.find((event) => event.id === activeEventId) || store.events[0] || null;
  const checkedIn = new Set(activeEvent?.attendeeIds ?? []);

  const attendeeRows = store.attendees.map((attendee) => `
    <tr>
      <td><input type="checkbox" name="attendeeIds" value="${escapeHtml(attendee.id)}" ${checkedIn.has(attendee.id) ? 'checked' : ''}></td>
      <td>${escapeHtml(attendee.firstName)}</td>
      <td>${escapeHtml(attendee.lastName)}</td>
      <td>${escapeHtml(attendee.isc2Number)}</td>
    </tr>`).join('');

  const eventOptions = store.events.map((event) => `
    <option value="${escapeHtml(event.id)}" ${activeEvent?.id === event.id ? 'selected' : ''}>${escapeHtml(event.name || `${event.group} Event`)} (${event.group})</option>`).join('');

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>ISC2 CPE Tracker</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 24px; max-width: 900px; }
    form { margin-bottom: 20px; padding: 12px; border: 1px solid #ddd; border-radius: 6px; }
    label { display: block; margin-top: 8px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    .msg { color: #065f46; }
    .err { color: #991b1b; }
    .inline { display: inline; border: none; padding: 0; margin-left: 8px; }
  </style>
</head>
<body>
  <h1>ISC2 CPE Tracker</h1>
  ${message ? `<p class="msg">${escapeHtml(message)}</p>` : ''}
  ${error ? `<p class="err">${escapeHtml(error)}</p>` : ''}

  <form method="post" action="/events">
    <h2>Create Event</h2>
    <label>Event Name (optional)<br><input name="name" maxlength="100"></label>
    <label>Group
      <select name="group">
        <option value="A">A</option>
        <option value="B">B</option>
      </select>
    </label>
    <label>Credits (0.5 to 10)
      <input name="credits" type="number" min="0.5" max="10" step="0.5" required>
    </label>
    <label>Description (max 100 chars, no commas)
      <input name="description" maxlength="100" required>
    </label>
    <button type="submit">Create Event</button>
  </form>

  <form method="get" action="/">
    <h2>Active Event</h2>
    <select name="eventId" ${store.events.length ? '' : 'disabled'}>
      ${eventOptions}
    </select>
    <button type="submit" ${store.events.length ? '' : 'disabled'}>Select Event</button>
    ${activeEvent ? `<a href="/events/${escapeHtml(activeEvent.id)}/export.csv">Export Spreadsheet (CSV)</a>` : ''}
  </form>

  <form method="post" action="/attendees">
    <h2>Add ISC2 Member</h2>
    <input type="hidden" name="eventId" value="${escapeHtml(activeEvent?.id || '')}">
    <label>First Name<br><input name="firstName" required></label>
    <label>Last Name<br><input name="lastName" required></label>
    <label>ISC2 Number<br><input name="isc2Number" required></label>
    <label><input type="checkbox" name="checkIn" value="yes" checked ${activeEvent ? '' : 'disabled'}> Check into active event</label>
    <button type="submit">Add Member</button>
  </form>

  <form method="post" action="/checkins">
    <h2>Check In Past Attendees</h2>
    <input type="hidden" name="eventId" value="${escapeHtml(activeEvent?.id || '')}">
    <table>
      <thead><tr><th>Check In</th><th>First Name</th><th>Last Name</th><th>ISC2 Number</th></tr></thead>
      <tbody>${attendeeRows || '<tr><td colspan="4">No attendees saved yet.</td></tr>'}</tbody>
    </table>
    <button type="submit" ${activeEvent ? '' : 'disabled'}>Save Check-Ins</button>
  </form>
</body>
</html>`;
}

app.get('/', (req, res) => {
  res.status(200).send(renderPage({ activeEventId: req.query.eventId }));
});

app.post('/events', (req, res) => {
  const groupError = validateGroup(req.body.group);
  if (groupError) {
    return res.status(400).send(renderPage({ error: groupError }));
  }

  const creditsError = validateCredits(req.body.credits);
  if (creditsError) {
    return res.status(400).send(renderPage({ error: creditsError }));
  }

  const descriptionError = validateDescription(req.body.description);
  if (descriptionError) {
    return res.status(400).send(renderPage({ error: descriptionError }));
  }

  const event = addEvent(req.body);
  return res.redirect(`/?eventId=${encodeURIComponent(event.id)}`);
});

app.post('/attendees', (req, res) => {
  const attendeeError = validateAttendee(req.body);
  if (attendeeError) {
    return res.status(400).send(renderPage({ activeEventId: req.body.eventId, error: attendeeError }));
  }

  const result = addAttendee(req.body);
  if (req.body.checkIn === 'yes' && req.body.eventId) {
    addCheckins(req.body.eventId, [result.attendee.id]);
  }

  const message = result.alreadyExisted
    ? 'Member already existed and was re-used.'
    : 'Member added.';

  return res.status(200).send(renderPage({ activeEventId: req.body.eventId, message }));
});

app.post('/checkins', (req, res) => {
  if (!req.body.eventId) {
    return res.status(400).send(renderPage({ error: 'Select an event first.' }));
  }

  const selected = req.body.attendeeIds
    ? (Array.isArray(req.body.attendeeIds) ? req.body.attendeeIds : [req.body.attendeeIds])
    : [];

  const event = addCheckins(req.body.eventId, selected);
  if (!event) {
    return res.status(404).send(renderPage({ error: 'Event not found.' }));
  }

  return res.status(200).send(renderPage({ activeEventId: req.body.eventId, message: 'Check-ins saved.' }));
});

app.get('/events/:eventId/export.csv', (req, res) => {
  const store = getStore();
  const event = store.events.find((row) => row.id === req.params.eventId);
  if (!event) {
    return res.status(404).send('Event not found');
  }

  const attendeeMap = new Map(store.attendees.map((attendee) => [attendee.id, attendee]));
  const rows = event.attendeeIds
    .map((id) => attendeeMap.get(id))
    .filter(Boolean)
    .map((attendee) => [
      attendee.firstName,
      attendee.lastName,
      attendee.isc2Number,
      event.group,
      event.credits,
      event.description,
    ]);

  const csv = [
    ['First Name', 'Last Name', 'ISC2 Number', 'Group', 'Credits', 'Description'],
    ...rows,
  ].map((cells) => cells.map((cell) => `"${`${cell ?? ''}`.replace(/"/g, '""')}"`).join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="isc2-event-${event.id}.csv"`);
  return res.status(200).send(csv);
});

module.exports = app;
