import * as productService from '../services/productService.js';
import { validateNewProduct } from '../validators/productValidator.js';
import { parseId } from '../utils/validation.js';

export function listProducts(req, res) {
  res.json({ data: productService.listProducts() });
}

export function getProduct(req, res) {
  res.json({ data: productService.getProductById(parseId(req.params.id)) });
}

export function createProduct(req, res) {
  const product = productService.createProduct(validateNewProduct(req.body));
  res.status(201).json({ data: product });
}
