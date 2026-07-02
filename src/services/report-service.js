const { db } = require('../lib/json-db');
const { AppError } = require('../helpers/errors');

exports.getDashboardStats = async () => {
  const today = new Date().toISOString().split('T')[0];
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const usersDb = db('users');
  const bookingsDb = db('bookings');
  const slotsDb = db('parking_slots');
  const paymentsDb = db('payments');

  const totalUsers = usersDb.count({ where: { role: 'customer' } });
  const todayBookings = bookingsDb.count({ where: { date: today } });
  const pendingBookings = bookingsDb.count({ where: { booking_status: 'pending' } });
  const confirmedBookings = bookingsDb.count({ where: { booking_status: 'confirmed' } });
  const availableSlots = slotsDb.count({ where: { status: 'available' } });
  const occupiedSlots = slotsDb.count({ where: { status: 'occupied' } });

  const allPayments = paymentsDb.findAll({ where: { status: 'success' } });
  const revenueThisMonth = allPayments
    .filter(p => new Date(p.createdAt) >= firstOfMonth)
    .reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

  const totalSlots = availableSlots + occupiedSlots;

  return {
    totalUsers,
    todayBookings,
    pendingBookings,
    confirmedBookings,
    revenueThisMonth,
    availableSlots,
    occupiedSlots,
    utilization: totalSlots > 0 ? Math.round((occupiedSlots / totalSlots) * 100) : 0,
  };
};

exports.getRevenueReport = async ({ startDate, endDate }) => {
  const payments = db('payments').findAll({ where: { status: 'success' } });
  let filtered = payments;
  if (startDate) filtered = filtered.filter(p => new Date(p.createdAt) >= new Date(startDate));
  if (endDate) filtered = filtered.filter(p => new Date(p.createdAt) <= new Date(endDate));

  const totalRevenue = filtered.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

  return { totalRevenue, totalTransactions: filtered.length, payments: filtered };
};

exports.getBookingReport = async ({ startDate, endDate }) => {
  let bookings = db('bookings').findAll();
  if (startDate) bookings = bookings.filter(b => b.date >= startDate);
  if (endDate) bookings = bookings.filter(b => b.date <= endDate);

  const statusCounts = {};
  bookings.forEach(b => {
    statusCounts[b.booking_status] = (statusCounts[b.booking_status] || 0) + 1;
  });

  return {
    total: bookings.length,
    byStatus: statusCounts,
    bookings,
  };
};
