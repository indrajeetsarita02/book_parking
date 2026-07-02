import bcrypt from 'bcryptjs';
import * as userRepo from '../repositories/user-repo.js';
import { signToken } from '../config/auth.js';
import { AppError } from '../helpers/errors.js';

export async function register({ name, email, mobile, password }) {
  const existing = await userRepo.findByEmail(email);
  if (existing) {
    throw new AppError('Email already registered', 409);
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await userRepo.create({
    name, email, mobile, password: hashedPassword, role: 'customer', status: 'active',
  });

  const token = signToken({
    id: user.id, email: user.email, role: user.role, name: user.name,
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, mobile: user.mobile, role: user.role },
  };
}

export async function login({ email, password }) {
  const user = await userRepo.findByEmail(email);
  if (!user || user.status === 'inactive') {
    throw new AppError('Invalid email or password', 401);
  }

  const isValid = await bcrypt.compare(password, user.password);
  if (!isValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signToken({
    id: user.id, email: user.email, role: user.role, name: user.name,
  });

  return {
    token,
    user: {
      id: user.id, name: user.name, email: user.email,
      mobile: user.mobile, role: user.role, avatar: user.avatar,
    },
  };
}

export async function getMe(userId) {
  const user = await userRepo.findById(userId);
  if (!user) throw new AppError('User not found', 404);
  return {
    id: user.id, name: user.name, email: user.email,
    mobile: user.mobile, role: user.role, status: user.status,
    avatar: user.avatar, createdAt: user.createdAt,
  };
}
