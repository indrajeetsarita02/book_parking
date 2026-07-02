import * as locationRepo from '../repositories/location-repo.js';
import * as slotRepo from '../repositories/slot-repo.js';
import { AppError } from '../helpers/errors.js';

export async function getAll({ page = 1, limit = 10, city, state, status, search } = {}) {
  const offset = (page - 1) * limit;
  const where = {};
  if (city) where.city = city;
  if (state) where.state = state;
  if (status) where.status = status;
  if (search) {
    where.$or = [
      { name: { $like: `%${search}%` } },
      { address: { $like: `%${search}%` } },
      { city: { $like: `%${search}%` } },
    ];
  }

  const { rows, count } = await locationRepo.findAndCountAll({
    where, limit, offset,
    order: [['createdAt', 'DESC']],
  });

  return {
    data: rows,
    pagination: {
      page: Number(page), limit: Number(limit),
      total: count, totalPages: Math.ceil(count / limit),
    },
  };
}

export async function getById(id) {
  const location = await locationRepo.findById(id);
  if (!location) throw new AppError('Location not found', 404);
  const slots = await slotRepo.findByLocation(id);
  return { ...location, slots };
}

export async function create(data) {
  return locationRepo.create(data);
}

export async function update(id, data) {
  const location = await locationRepo.findById(id);
  if (!location) throw new AppError('Location not found', 404);
  await locationRepo.update(id, data);
  return getById(id);
}

export async function deleteLocation(id) {
  const location = await locationRepo.findById(id);
  if (!location) throw new AppError('Location not found', 404);
  await locationRepo.deleteLocation(id);
}
