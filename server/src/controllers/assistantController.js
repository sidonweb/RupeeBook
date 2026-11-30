import { respondToMessage } from '../assistant/index.js';
import { validateSaleInput } from '../validators/saleValidator.js';
import { sanitizePending } from '../validators/assistantValidator.js';
import AppError from '../utils/AppError.js';

const MAX_TEXT_LENGTH = 500;

// Body: { text, pending, lang } for a spoken/typed turn, or { edit, pending, lang }
// when the manual edit sheet changes a previewed sale. lang: 'hi' (default) or 'en'.
export function handleAssistantMessage(req, res) {
  const { text, pending, edit, lang } = req.body ?? {};

  if (edit === undefined && (typeof text !== 'string' || text.length > MAX_TEXT_LENGTH)) {
    throw AppError.badRequest('Some fields are invalid', { text: `must be text up to ${MAX_TEXT_LENGTH} characters` });
  }
  if (pending !== undefined && pending !== null && (typeof pending !== 'object' || Array.isArray(pending))) {
    throw AppError.badRequest('Some fields are invalid', { pending: 'must be an object or null' });
  }

  const response = respondToMessage({
    text,
    pending: sanitizePending(pending),
    edit: edit === undefined ? undefined : validateSaleInput(edit),
    lang,
  });
  res.json({ data: response });
}
