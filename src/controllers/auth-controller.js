import * as authService from '../services/auth-service.js';
import { success } from '../helpers/response.js';

export async function register(req) {
  const result = await authService.register(req.validatedBody);
  return { ...success(result.user, 'Registration successful'), token: result.token };
}

export async function login(req) {
  const result = await authService.login(req.validatedBody);
  return { ...success(result.user, 'Login successful'), token: result.token };
}

export async function me(req) {
  const user = await authService.getMe(req.user.id);
  return success(user);
}
