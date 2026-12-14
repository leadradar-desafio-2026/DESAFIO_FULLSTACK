// Registro de eventos de seguridad (guía de Ciber, tema 13).
// Una línea JSON por evento. NUNCA se registran contraseñas, cookies, tokens ni emails.
export function securityLog(req, evento, extra = {}) {
  console.log(
    JSON.stringify({
      fecha: new Date().toISOString(),
      requestId: req.id,
      evento,
      usuario: req.user?.id ?? null,
      ruta: req.originalUrl.split('?')[0].slice(0, 200),
      ...extra,
    }),
  );
}
