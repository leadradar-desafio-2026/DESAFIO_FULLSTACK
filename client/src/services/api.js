const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'leadradar_token';

// --- Sesión (el token se guarda en sessionStorage) ---
export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
}

// App.jsx registra aquí qué hacer si la sesión caduca (volver al login)
let onUnauthorized = () => {};
export function setOnUnauthorized(callback) {
  onUnauthorized = callback;
}

// --- Petición común ---
async function request(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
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
      clearToken();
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

export function getProvinces() {
  return request('/provinces');
}

export function getProvinceCompanies(code) {
  return request(`/provinces/${encodeURIComponent(code)}/companies`);
}

// --- Login ---
export async function login(email, password) {
  const data = await request('/auth/login', { method: 'POST', body: { email, password } });
  saveToken(data.token);
  return data.user;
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