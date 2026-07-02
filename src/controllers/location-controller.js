import * as locationService from '../services/location-service.js';
import { success, paginated } from '../helpers/response.js';

export async function list(req) {
  const { page, limit, city, state, status, search } = Object.fromEntries(
    new URL(req.url).searchParams.entries()
  );
  const result = await locationService.getAll({ page, limit, city, state, status, search });
  return paginated(result.data, result.pagination);
}

export async function getById(req) {
  const location = await locationService.getById(req.params.id);
  return success(location);
}

export async function create(req) {
  const location = await locationService.create(req.validatedBody);
  return success(location, 'Location created successfully');
}

export async function update(req) {
  const location = await locationService.update(req.params.id, req.validatedBody);
  return success(location, 'Location updated successfully');
}

export async function deleteLocation(req) {
  await locationService.deleteLocation(req.params.id);
  return success(null, 'Location deleted successfully');
}
