import { createValidator } from '../utils/validation.js';

export function validateNewParty(body) {
  const check = createValidator(body);
  const party = {
    name: check.requiredString('name'),
    phone: check.optionalPhone('phone'),
  };
  check.assertValid();
  return party;
}
