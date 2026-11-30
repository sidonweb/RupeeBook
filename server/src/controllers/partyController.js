import { validateNewParty } from '../validators/partyValidator.js';
import { parseId } from '../utils/validation.js';

// Same handlers for /customers and /suppliers, bound to the matching service.
export function createPartyController(service) {
  return {
    list(req, res) {
      res.json({ data: { items: service.list(), pending: service.getPendingSummary() } });
    },

    show(req, res) {
      res.json({ data: service.getById(parseId(req.params.id)) });
    },

    create(req, res) {
      res.status(201).json({ data: service.create(validateNewParty(req.body)) });
    },
  };
}
