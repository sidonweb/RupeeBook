import { createValidator } from '../utils/validation.js';

export function validateNewProduct(body) {
  const check = createValidator(body);
  const product = {
    name: check.requiredString('name'),
    unit: check.requiredString('unit', { maxLength: 20 }),
    quantity: check.nonNegativeNumber('quantity'),
    // Paise, so it must be whole.
    sellingPrice: check.nonNegativeNumber('sellingPrice', { integer: true }),
  };
  check.assertValid();
  return product;
}
