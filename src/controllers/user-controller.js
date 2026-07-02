import * as userService from '../services/user-service.js';
import { success, paginated } from '../helpers/response.js';

export async function list(req) {
  const { page, limit, search, role, status } = Object.fromEntries(
    new URL(req.url).searchParams.entries()
  );
  const result = await userService.getAll({ page, limit, search, role, status });
  return paginated(result.data, result.pagination);
}

export async function getById(req) {
  const user = await userService.getById(req.params.id);
  return success(user);
}

export async function create(req) {
  const user = await userService.create(req.validatedBody);
  return success(user, 'User created successfully');
}

export async function update(req) {
  const user = await userService.update(req.params.id, req.validatedBody);
  return success(user, 'User updated successfully');
}

export async function deleteUser(req) {
  await userService.deleteUser(req.params.id);
  return success(null, 'User deleted successfully');
}
