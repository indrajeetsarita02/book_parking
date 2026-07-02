import * as slotRepo from '../repositories/slot-repo.js';
import * as locationRepo from '../repositories/location-repo.js';
import { AppError } from '../helpers/errors.js';

export async function getAll({ page = 1, limit = 50, location_id, vehicle_type, status } = {}) {
  const offset = (page - 1) * limit;
  const where = {};
  if (location_id) where.location_id = location_id;
  if (vehicle_type) where.vehicle_type = vehicle_type;
  if (status) where.status = status;

  const { rows, count } = await slotRepo.findAndCountAll({
    where, limit, offset,
    include: [{ model: { name: 'Location' }, attributes: ['id', 'name', 'city', 'state'] }],
    order: [['slot_number', 'ASC']],
  });

  return {
    data: rows,
    pagination: {
      page: Number(page), limit: Number(limit),
      total: count, totalPages: Math.ceil(count / limit),
    },
  };
}

export async function getByLocation(locationId, vehicleType) {
  const location = await locationRepo.findById(locationId);
  if (!location) throw new AppError('Location not found', 404);

  const where = { location_id: locationId };
  if (vehicleType) where.vehicle_type = vehicleType;

  const slots = await slotRepo.findAll({ where, order: [['slot_number', 'ASC']] });
  return slots;
}

export async function getById(id) {
  const slot = await slotRepo.findById(id);
  if (!slot) throw new AppError('Slot not found', 404);
  return slot;
}

export async function create(data) {
  const location = await locationRepo.findById(data.location_id);
  if (!location) throw new AppError('Location not found', 404);

  const slot = await slotRepo.create(data);

  const count = await slotRepo.findAll({ where: { location_id: data.location_id } });
  await locationRepo.update(data.location_id, { total_slots: count.length });

  return slot;
}

export async function update(id, data) {
  const slot = await slotRepo.findById(id);
  if (!slot) throw new AppError('Slot not found', 404);
  await slotRepo.update(id, data);
  return getById(id);
}

export async function deleteSlot(id) {
  const slot = await slotRepo.findById(id);
  if (!slot) throw new AppError('Slot not found', 404);
  await slotRepo.deleteSlot(id);
}
