const test = require('node:test');
const assert = require('node:assert/strict');

const {
  validateAttendee,
  validateCredits,
  validateDescription,
  validateGroup,
} = require('../src/validation');

test('validateCredits accepts 0.5 increments and bounds', () => {
  assert.equal(validateCredits('0.5'), null);
  assert.equal(validateCredits('10'), null);
  assert.match(validateCredits('1.25'), /0.5 increments/);
  assert.match(validateCredits('10.5'), /between 0.5 and 10/);
});

test('validateDescription enforces length and comma rule', () => {
  assert.equal(validateDescription('Valid "quoted" description'), null);
  assert.match(validateDescription('with,comma'), /cannot include commas/);
  assert.match(validateDescription('x'.repeat(101)), /100 characters/);
});

test('validateGroup only accepts A or B', () => {
  assert.equal(validateGroup('A'), null);
  assert.equal(validateGroup('B'), null);
  assert.match(validateGroup('C'), /A or B/);
});

test('validateAttendee requires all fields', () => {
  assert.equal(validateAttendee({ firstName: 'A', lastName: 'B', isc2Number: '123' }), null);
  assert.match(validateAttendee({ firstName: '', lastName: 'B', isc2Number: '123' }), /First name/);
});
