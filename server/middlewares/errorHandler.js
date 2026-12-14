import { securityLog } from '../utils/securityLog.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  if (status >= 500) {
    console.error(req.id, err);
    securityLog(req, 'error_servidor', { estado: status });
  } else if ((status === 401 || status === 403) && !req.loginFailed) {
    securityLog(req, 'acceso_denegado', { estado: status });
  }

  let message = 'Error interno. Inténtalo más tarde.';
  if (err.isPublic) {
    message = err.message;
  } else if (status < 500) {
    message = 'Petición no válida';
  }

  const body = { error: message };
  if (status >= 500) body.codigo = req.id; // para buscarlo en los registros
  res.status(status).json(body);
}
