import * as bookingService from '../services/booking-service.js';
import { success, paginated } from '../helpers/response.js';

export async function list(req) {
  const { page, limit, status, location_id, date, search } = Object.fromEntries(
    new URL(req.url).searchParams.entries()
  );
  const result = await bookingService.getAll({
    page, limit, status, location_id, date, search,
  });
  return paginated(result.data, result.pagination);
}

export async function getById(req) {
  const booking = await bookingService.getById(req.params.id);
  return success(booking);
}

export async function myBookings(req) {
  const { page, limit } = Object.fromEntries(new URL(req.url).searchParams.entries());
  const result = await bookingService.getByUser(req.user.id, { page, limit });
  return paginated(result.data, result.pagination);
}

export async function create(req) {
  const booking = await bookingService.create(req.user.id, req.validatedBody);
  return success(booking, 'Booking created successfully');
}

export async function confirm(req) {
  const booking = await bookingService.confirm(req.params.id);
  return success(booking, 'Booking confirmed successfully');
}

export async function cancel(req) {
  const booking = await bookingService.cancel(req.params.id);
  return success(booking, 'Booking cancelled successfully');
}

export async function checkin(req) {
  const booking = await bookingService.checkin(req.params.id);
  return success(booking, 'Check-in successful');
}

export async function checkout(req) {
  const booking = await bookingService.checkout(req.params.id);
  return success(booking, 'Check-out successful');
}
