// El front y la API van por la misma web: Vercel (y Vite en local) pasan /api al back.
// Así la cookie de sesión es de "esta web" y el navegador la manda sola.
const API_URL = '/api';

// La sesión va en una cookie HttpOnly que pone el servidor: JavaScript no la ve ni la guarda.

// App.jsx registra aquí qué hacer si la sesión caduca (volver al login)
let onUnauthorized = () => {};
export function setOnUnauthorized(callback) {
  onUnauthorized = callback;
}

// --- Petición común ---
async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('No se puede conectar con el servidor');
  }

  // 204 todo bien, pero sin contenido (al borrar)
  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // Sesión caducada o token no válido (pero no en el propio login)
    if (response.status === 401 && path !== '/auth/login') {
      onUnauthorized();
    }
    throw new Error(data?.error || 'Error inesperado. Inténtalo más tarde.');
  }

  return data;
}

// --- Rutas públicas (las de siempre) ---
export function getCompany(domain) {
  return request(`/companies/${encodeURIComponent(domain)}`);
}

// Quién lleva la empresa (nombre y estado). Necesita sesión
export function getCompanyOwner(domain) {
  return request(`/companies/${encodeURIComponent(domain)}/owner`);
}

export function getProvinces() {
  return request('/provinces');
}

export function getProvinceCompanies(code) {
  return request(`/provinces/${encodeURIComponent(code)}/companies`);
}

// --- Login ---
export async function login(email, password) {
  const data = await request('/auth/login', { method: 'POST', body: { email, password } });
  return data.user;
}

export function logout() {
  return request('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return request('/auth/me');
}

// --- Leads ---
export function getMyLeads() {
  return request('/leads');
}

export function addLead(domain, note = '') {
  return request('/leads', { method: 'POST', body: { domain, note } });
}

export function updateLead(id, changes) {
  return request(`/leads/${id}`, { method: 'PATCH', body: changes });
}

export function deleteLead(id) {
  return request(`/leads/${id}`, { method: 'DELETE' });
}

export function getTeamLeads() {
  return request('/team/leads');
}

// --- Equipo (solo jefe) ---
export function getSalespeople() {
  return request('/team/users');
}

export function addSalesperson(name, email, password) {
  return request('/team/users', { method: 'POST', body: { name, email, password } });
}

// Listado de empresas con filtros y páginas (botón "Ver todas" del mapa).
// Solo manda los filtros que tienen valor: el back rechaza los vacíos (sector=).
export function getCompanyList(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value !== undefined && value !== null) {
      params.set(key, value);
    }
  }
  return request(`/companies?${params}`);
}