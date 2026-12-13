function storedSession() {
  try {
    return JSON.parse(localStorage.getItem('student-api-session')) || null;
  } catch {
    return null;
  }
}

let session = storedSession();

export function getSession() {
  return session;
}

export function saveSession(nextSession) {
  session = nextSession;
  if (nextSession) localStorage.setItem('student-api-session', JSON.stringify(nextSession));
  else localStorage.removeItem('student-api-session');
}

async function request(path, options = {}, retry = true) {
  const headers = { ...options.headers };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (session?.token) headers.Authorization = `Bearer ${session.token}`;

  const response = await fetch(path, { ...options, headers });
  if (response.status === 401 && retry && session?.refreshToken) {
    const refreshed = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (refreshed.ok) {
      saveSession(await refreshed.json());
      return request(path, options, false);
    }
    saveSession(null);
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }

  return response.status === 204 ? null : response.json();
}

export const api = {
  health: () => request('/api/health'),
  students: ({ page, limit, search, sort }) => {
    const params = new URLSearchParams({ page, limit });
    if (search) params.set('search', search);
    if (sort) params.set('sort', sort);
    return request(`/api/students?${params}`);
  },
  createStudent: (student) =>
    request('/api/students', { method: 'POST', body: JSON.stringify(student) }),
  updateStudent: (id, student) =>
    request(`/api/students/${id}`, { method: 'PATCH', body: JSON.stringify(student) }),
  deleteStudent: (id) => request(`/api/students/${id}`, { method: 'DELETE' }),
  authenticate: (mode, credentials) =>
    request(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify(credentials) }),
};
