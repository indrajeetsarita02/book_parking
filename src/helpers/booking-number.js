const { db } = require('../lib/json-db');
const BOOKING_NUMBER_PREFIX = 'PBK';

async function generateBookingNumber() {
  const date = new Date();
  const yy = date.getFullYear().toString().slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const dateStr = `${yy}${mm}${dd}`;

  const today = date.toISOString().split('T')[0];
  const count = db('bookings').count({ where: { date: today } });
  const seq = String(count + 1).padStart(4, '0');

  return `${BOOKING_NUMBER_PREFIX}${dateStr}${seq}`;
}

module.exports = { generateBookingNumber };
