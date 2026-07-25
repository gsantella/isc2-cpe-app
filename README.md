# isc2-cpe-app

Simple web app to track ISC2 event attendees and export an ISC2 submission spreadsheet (CSV format).

## Features

- Keep a reusable list of past attendees (first name, last name, ISC2 number)
- Create events with:
  - Group (`A` or `B`)
  - Credits (`0.5` to `10` in `0.5` increments)
  - Description (max 100 chars, no commas; single/double quotes allowed)
- Quickly check in existing attendees to the active event
- Add a new attendee and check them in immediately
- Export attendee data for an event as a spreadsheet-compatible CSV file

## Run

```bash
npm install
npm start
```

Then open `http://localhost:3000`.

## Test

```bash
npm test
```
