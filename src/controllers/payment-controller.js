import * as paymentService from '../services/payment-service.js';
import { success } from '../helpers/response.js';

export async function create(req, body) {
  const payment = await paymentService.create(body);
  return success(payment, 'Payment successful');
}

export async function list(req) {
  const { page, limit } = Object.fromEntries(new URL(req.url).searchParams.entries());
  const result = await paymentService.getAll({ page, limit });
  return success(result.data);
}

export async function getById(req) {
  const payment = await paymentService.getById(req.params.id);
  return success(payment);
}
