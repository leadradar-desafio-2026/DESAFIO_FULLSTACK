const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export async function getCompany(domain) {
  let response;
  try {
    response = await fetch(`${API_URL}/companies/${encodeURIComponent(domain)}`);
  } catch {
    throw new Error('No se puede conectar con el servidor');
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || 'Error inesperado. Inténtalo más tarde.');
  }

  return data;
}
