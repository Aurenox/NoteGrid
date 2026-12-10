export function resolveApiBase(env = {}) {
  // Vercel hosts the API proxy on the same origin as the frontend.
  // Do not use a stale cross-origin VITE_API_URL in production builds.
  const url = env.PROD ? '/api' : (env.VITE_API_URL || 'http://localhost:5000/api');
  return url.replace(/\/+$/, '');
}

const base = resolveApiBase(import.meta.env);
export function createNotesApi({ baseUrl = base, fetcher = fetch } = {}) {
  async function request(path, { method = 'GET', data, signal } = {}) {
    let response;
    try {
      response = await fetcher(baseUrl + path, {
        method, signal,
        ...(data !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {})
      });
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      throw new Error('Cannot connect to NoteGrid. Check that the API is running and try again.');
    }
    if (!response.ok) {
      let message;
      try { message = (await response.json()).message; } catch { /* non-JSON response */ }
      throw new Error(message || 'Request failed (' + response.status + '). Please try again.');
    }
    return response.status === 204 ? null : response.json();
  }

  return {
    list: (signal) => request('/notes', { signal }),
    create: (data) => request('/notes', { method: 'POST', data }),
    update: (id, data) => request('/notes/' + encodeURIComponent(id), { method: 'PUT', data }),
    remove: (id) => request('/notes/' + encodeURIComponent(id), { method: 'DELETE' })
  };
}

export const notesApi = createNotesApi();
