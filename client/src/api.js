const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error(`Server returned an unexpected response (${res.status})`);
  }

  if (!res.ok) {
    const error = new Error(body.error || `Request failed (${res.status})`);
    error.details = body.details;
    throw error;
  }
  return body;
}

export const api = {
  health: () => request('/health'),
  meta: () => request('/meta'),
  listStudents: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) query.set(key, value);
    });
    const suffix = query.toString();
    return request(`/students${suffix ? `?${suffix}` : ''}`);
  },
  getStudent: (id) => request(`/students/${id}`),
  createStudent: (payload) =>
    request('/students', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudent: (id, payload) =>
    request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStudent: (id) => request(`/students/${id}`, { method: 'DELETE' }),
};
