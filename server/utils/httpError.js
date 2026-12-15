export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  error.isPublic = true;
  return error;
}
