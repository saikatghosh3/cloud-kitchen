async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const supabase = null;

export async function signIn(email, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function signOut() {
  return request('/api/auth/logout', { method: 'POST' });
}

export async function getCurrentUser() {
  const data = await request('/api/auth/me');
  return data.user;
}

export async function getUserProfile(userId) {
  const user = await getCurrentUser();
  return user?.id === userId ? user : null;
}

export async function isAdmin(userId) {
  const profile = await getUserProfile(userId);
  return profile?.role === 'admin';
}

export async function updateUserProfile(userId, updates) {
  return request('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}
