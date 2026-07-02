import bcrypt from 'bcryptjs';
import * as userRepo from '../repositories/user-repo.js';
import { AppError } from '../helpers/errors.js';

export async function getAll({ page = 1, limit = 10, search, role, status } = {}) {
  const offset = (page - 1) * limit;
  const where = {};
  if (role) where.role = role;
  if (status) where.status = status;
  if (search) {
    where.$or = [
      { name: { $like: `%${search}%` } },
      { email: { $like: `%${search}%` } },
      { mobile: { $like: `%${search}%` } },
    ];
  }

  const { rows, count } = await userRepo.findAndCountAll({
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
  const user = await userRepo.findById(id);
  if (!user) throw new AppError('User not found', 404);
  return user;
}

export async function create(data) {
  const existing = await userRepo.findByEmail(data.email);
  if (existing) throw new AppError('Email already exists', 409);

  const hashedPassword = await bcrypt.hash(data.password, 10);
  const user = await userRepo.create({ ...data, password: hashedPassword });
  return user;
}

export async function update(id, data) {
  const user = await userRepo.findById(id);
  if (!user) throw new AppError('User not found', 404);

  if (data.password) {
    data.password = await bcrypt.hash(data.password, 10);
  }
  await userRepo.update(id, data);
  return getById(id);
}

export async function deleteUser(id) {
  const user = await userRepo.findById(id);
  if (!user) throw new AppError('User not found', 404);
  await userRepo.deleteUser(id);
}
