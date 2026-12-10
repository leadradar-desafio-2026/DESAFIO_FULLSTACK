// Limpia y valida el dominio

// Forma de un dominio público: trozos de letras, números y guiones separados
// por puntos, y que termine en letras (.es, .com). Por eso las IPs no pasan.
const DOMAIN_REGEX = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

// Terminaciones de redes internas que nunca deben consultarse (protección SSRF)
const BLOCKED_SUFFIXES = ['.local', '.internal', '.localhost', '.lan', '.home', '.corp'];

export function cleanDomain(input) {
  if (typeof input !== 'string') return null;

  // 1. Limpiar: quitar el "envoltorio" paso a paso
  let domain = input.trim().toLowerCase();
  domain = domain.replace(/^[a-z]+:\/\//, ''); // https://
  domain = domain.split(/[/?#]/)[0]; // /contacto, ?q=1, #seccion
  domain = domain.split(':')[0]; // :8080
  domain = domain.replace(/^www\./, ''); // www.
  domain = domain.replace(/\.$/, ''); // punto final: "empresa.es."

  // 2. Validar: si algo no cuadra, null
  if (!DOMAIN_REGEX.test(domain)) return null;
  if (domain === 'localhost') return null;
  if (BLOCKED_SUFFIXES.some((suffix) => domain.endsWith(suffix))) return null;

  return domain;
}
