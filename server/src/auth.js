import jwt from 'jsonwebtoken';
import { q } from './db.js';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

export const signToken = (user) =>
  jwt.sign({ id: user.id }, SECRET, { expiresIn: '14d' });

export const publicUser = (u) => ({
  id: u.id,
  nick: u.nick,
  email: u.email,
  role: u.role,
  notify: u.notify,
});

// Читает токен (если есть) и кладёт пользователя в req.user
export async function loadUser(req, _res, next) {
  req.user = null;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const { id } = jwt.verify(header.slice(7), SECRET);
      const { rows } = await q('SELECT * FROM users WHERE id=$1', [id]);
      if (rows[0] && !rows[0].banned) req.user = rows[0];
    } catch {
      /* неверный токен = гость */
    }
  }
  next();
}

export const requireAuth = (req, res, next) =>
  req.user ? next() : res.status(401).json({ error: 'Требуется вход в аккаунт' });

export const requireAdmin = (req, res, next) =>
  req.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Недостаточно прав' });
