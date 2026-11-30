const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');

export async function api(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
  } catch {
    throw new Error('Cannot reach the API. Check your connection and the server URL.');
  }
  let data;
  try { data = await response.json(); }
  catch { throw new Error('The API returned an unexpected response.'); }
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status}).`);
    err.fields = data.fields || {};
    err.status = response.status;
    throw err;
  }
  return data;
}
