import * as slotService from '../services/slot-service.js';
import { success, paginated } from '../helpers/response.js';

export async function list(req) {
  const { page, limit, location_id, vehicle_type, status } = Object.fromEntries(
    new URL(req.url).searchParams.entries()
  );
  const result = await slotService.getAll({ page, limit, location_id, vehicle_type, status });
  return paginated(result.data, result.pagination);
}

export async function getByLocation(req) {
  const { vehicle_type } = Object.fromEntries(new URL(req.url).searchParams.entries());
  const slots = await slotService.getByLocation(req.params.id, vehicle_type);
  return success(slots);
}

export async function getById(req) {
  const slot = await slotService.getById(req.params.id);
  return success(slot);
}

export async function create(req) {
  const slot = await slotService.create(req.validatedBody);
  return success(slot, 'Slot created successfully');
}

export async function update(req) {
  const slot = await slotService.update(req.params.id, req.validatedBody);
  return success(slot, 'Slot updated successfully');
}

export async function deleteSlot(req) {
  await slotService.deleteSlot(req.params.id);
  return success(null, 'Slot deleted successfully');
}
