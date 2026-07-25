function validateCredits(value) {
  const credits = Number(value);
  if (!Number.isFinite(credits) || credits < 0.5 || credits > 10) {
    return 'Credits must be between 0.5 and 10.';
  }

  if (!Number.isInteger(credits * 2)) {
    return 'Credits must be in 0.5 increments.';
  }

  return null;
}

function validateDescription(value) {
  const description = `${value ?? ''}`.trim();
  if (description.length === 0) {
    return 'Description is required.';
  }

  if (description.length > 100) {
    return 'Description must be 100 characters or fewer.';
  }

  if (description.includes(',')) {
    return 'Description cannot include commas.';
  }

  return null;
}

function validateGroup(value) {
  if (value !== 'A' && value !== 'B') {
    return 'Group must be A or B.';
  }

  return null;
}

function validateAttendee({ firstName, lastName, isc2Number }) {
  if (!`${firstName ?? ''}`.trim()) {
    return 'First name is required.';
  }

  if (!`${lastName ?? ''}`.trim()) {
    return 'Last name is required.';
  }

  if (!`${isc2Number ?? ''}`.trim()) {
    return 'ISC2 number is required.';
  }

  return null;
}

module.exports = {
  validateAttendee,
  validateCredits,
  validateDescription,
  validateGroup,
};
