export function success(data, message = 'Success') {
  return { success: true, data, message };
}

export function paginated(data, pagination, message = 'Success') {
  return { success: true, data, pagination, message };
}

export function error(message, statusCode = 500, errors = []) {
  return { success: false, message, errors, statusCode };
}
