import * as reportService from '../services/report-service.js';
import { success } from '../helpers/response.js';

export async function dashboard(req) {
  const stats = await reportService.getDashboardStats();
  return success(stats);
}

export async function revenue(req) {
  const { startDate, endDate } = Object.fromEntries(new URL(req.url).searchParams.entries());
  const report = await reportService.getRevenueReport({ startDate, endDate });
  return success(report);
}

export async function bookings(req) {
  const { startDate, endDate } = Object.fromEntries(new URL(req.url).searchParams.entries());
  const report = await reportService.getBookingReport({ startDate, endDate });
  return success(report);
}
