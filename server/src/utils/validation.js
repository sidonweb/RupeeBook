import AppError from './AppError.js';

// Small field checkers. Each returns the cleaned value or records an error,
// so a request reports every bad field at once instead of one per round trip.
export function createValidator(body) {
  const errors = {};
  const source = body && typeof body === 'object' ? body : {};

  return {
    requiredString(field, { maxLength = 120 } = {}) {
      const value = source[field];
      if (typeof value !== 'string' || value.trim() === '') {
        errors[field] = 'is required';
        return undefined;
      }
      if (value.trim().length > maxLength) {
        errors[field] = `must be at most ${maxLength} characters`;
        return undefined;
      }
      return value.trim();
    },

    optionalPhone(field) {
      const value = source[field];
      if (value === undefined || value === null || value === '') return null;
      const digits = String(value).replace(/[\s-]/g, '').replace(/^\+?91(?=\d{10}$)/, '');
      if (!/^\d{10}$/.test(digits)) {
        errors[field] = 'must be a 10-digit mobile number';
        return undefined;
      }
      return digits;
    },

    nonNegativeNumber(field, { integer = false } = {}) {
      const value = source[field];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        errors[field] = 'must be a number zero or above';
        return undefined;
      }
      if (integer && !Number.isInteger(value)) {
        errors[field] = 'must be a whole number';
        return undefined;
      }
      return value;
    },

    // Throws once with all collected field errors.
    assertValid() {
      if (Object.keys(errors).length > 0) {
        throw AppError.badRequest('Some fields are invalid', errors);
      }
    },
  };
}

export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw AppError.badRequest('Invalid id');
  }
  return id;
}
