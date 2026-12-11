const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

// Pide algo al back y devuelve el JSON, o lanza un error con un mensaje claro
async function request(path) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`);
  } catch {
    throw new Error('No se puede conectar con el servidor');
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || 'Error inesperado. Inténtalo más tarde.');
  }

  return data;
}

export function getCompany(domain) {
  return request(`/companies/${encodeURIComponent(domain)}`);
}

export function getProvinces() {
  return request('/provinces');
}

export function getProvinceCompanies(code) {
  return request(`/provinces/${encodeURIComponent(code)}/companies`);
}