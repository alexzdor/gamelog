// Тонкая обёртка над fetch: подставляет токен и превращает ошибки API в Error
let token = null;
try { token = localStorage.getItem('token'); } catch {}

export function setToken(t) {
  token = t;
  try { t ? localStorage.setItem('token', t) : localStorage.removeItem('token'); } catch {}
}
export const hasToken = () => Boolean(token);

async function req(method, path, body) {
  const res = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error || 'Ошибка запроса');
    e.status = res.status;
    throw e;
  }
  return data;
}

export const api = {
  get: (p) => req('GET', p),
  post: (p, b = {}) => req('POST', p, b),
  put: (p, b = {}) => req('PUT', p, b),
  patch: (p, b = {}) => req('PATCH', p, b),
  del: (p) => req('DELETE', p),
};
