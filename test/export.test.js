const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const app = require('../src/app');
const { DB_PATH } = require('../src/store');

function request(pathname, method = 'GET', body = null, contentType = 'application/x-www-form-urlencoded') {
  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => {
      const port = server.address().port;
      const req = require('node:http').request({
        hostname: '127.0.0.1',
        port,
        path: pathname,
        method,
        headers: body
          ? {
              'Content-Type': contentType,
              'Content-Length': Buffer.byteLength(body),
            }
          : undefined,
      }, (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          server.close();
          resolve({ statusCode: res.statusCode, headers: res.headers, body: data });
        });
      });
      req.on('error', (error) => {
        server.close();
        reject(error);
      });
      if (body) req.write(body);
      req.end();
    });
  });
}

test('creates event, adds attendee, and exports csv', async () => {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify({ attendees: [], events: [] }, null, 2));

  const eventResponse = await request('/events', 'POST', 'name=July+Meeting&group=A&credits=1.5&description=Security+update');
  assert.equal(eventResponse.statusCode, 302);
  const location = eventResponse.headers.location;
  assert.ok(location);
  const eventId = new URL(`http://localhost${location}`).searchParams.get('eventId');
  assert.ok(eventId);

  const addMemberResponse = await request('/attendees', 'POST', `firstName=Grace&lastName=Santella&isc2Number=ISC2001&eventId=${encodeURIComponent(eventId)}&checkIn=yes`);
  assert.equal(addMemberResponse.statusCode, 200);

  const exportResponse = await request(`/events/${encodeURIComponent(eventId)}/export.csv`);
  assert.equal(exportResponse.statusCode, 200);
  assert.match(exportResponse.body, /"Grace","Santella","ISC2001","A","1.5","Security update"/);
  assert.match(exportResponse.body, /"First Name","Last Name","ISC2 Number"/);
});
