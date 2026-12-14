import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { q } from '../db.js';
import { signToken, publicUser, requireAuth } from '../auth.js';
import { h, fail, str, isEmail } from '../util.js';

const r = Router();

r.post('/register', h(async (req, res) => {
  const nick = str(req.body.nick, { min: 3, max: 20, name: 'Ник' });
  if (!/^[\p{L}\p{N}_-]+$/u.test(nick)) fail(400, 'Ник: только буквы, цифры, «_» и «-»');
  const email = str(req.body.email, { min: 5, max: 120, name: 'Email' });
  if (!isEmail(email)) fail(400, 'Введите корректный email');
  const password = str(req.body.password, { min: 6, max: 72, name: 'Пароль' });
  const hash = await bcrypt.hash(password, 10);
  try {
    const { rows } = await q(
      'INSERT INTO users (nick,email,password_hash) VALUES ($1,$2,$3) RETURNING *',
      [nick, email, hash]
    );
    res.status(201).json({ token: signToken(rows[0]), user: publicUser(rows[0]) });
  } catch (e) {
    if (e.code === '23505') fail(409, 'Этот ник или email уже заняты');
    throw e;
  }
}));

r.post('/login', h(async (req, res) => {
  const id = str(req.body.identifier, { min: 1, max: 120, name: 'Логин' });
  const password = str(req.body.password, { min: 1, max: 72, name: 'Пароль' });
  const { rows } = await q(
    'SELECT * FROM users WHERE lower(email)=lower($1) OR lower(nick)=lower($1)',
    [id]
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash)))
    fail(401, 'Неверный логин или пароль');
  if (u.banned) fail(403, 'Аккаунт заблокирован');
  res.json({ token: signToken(u), user: publicUser(u) });
}));

r.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

r.patch('/me', requireAuth, h(async (req, res) => {
  const notify = Boolean(req.body.notify);
  const { rows } = await q('UPDATE users SET notify=$1 WHERE id=$2 RETURNING *', [notify, req.user.id]);
  res.json({ user: publicUser(rows[0]) });
}));

export default r;
