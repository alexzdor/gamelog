import { Router } from 'express';
import { q } from '../db.js';
import { requireAuth, requireAdmin } from '../auth.js';
import { h, fail, intId, FEEDBACK_STATUSES } from '../util.js';

const r = Router();
r.use(requireAuth, requireAdmin);

r.get('/overview', h(async (_req, res) => {
  const one = async (sql) => (await q(sql)).rows[0].n;
  res.json({
    users: await one('SELECT COUNT(*)::int AS n FROM users'),
    games: await one('SELECT COUNT(*)::int AS n FROM games'),
    entries: await one('SELECT COUNT(*)::int AS n FROM library'),
    newFeedback: await one("SELECT COUNT(*)::int AS n FROM feedback WHERE status='Новое'"),
    newReports: await one("SELECT COUNT(*)::int AS n FROM reports WHERE status='new'"),
  });
}));

// --- Модерация рецензий ---
r.get('/reviews', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT rv.id, rv.body, rv.hidden, rv.created_at, u.nick, g.title
     FROM reviews rv JOIN users u ON u.id=rv.user_id JOIN games g ON g.id=rv.game_id
     WHERE rv.is_public ORDER BY rv.created_at DESC LIMIT 100`);
  res.json({ items: rows });
}));
r.patch('/reviews/:id', h(async (req, res) => {
  await q('UPDATE reviews SET hidden=$1 WHERE id=$2', [Boolean(req.body.hidden), intId(req.params.id)]);
  res.json({ ok: true });
}));
r.delete('/reviews/:id', h(async (req, res) => {
  await q('DELETE FROM reviews WHERE id=$1', [intId(req.params.id)]);
  res.json({ ok: true });
}));

// --- Модерация списков ---
r.get('/lists', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT l.id, l.title, l.description, l.hidden, u.nick
     FROM lists l JOIN users u ON u.id=l.user_id WHERE l.is_public ORDER BY l.created_at DESC LIMIT 100`);
  res.json({ items: rows });
}));
r.patch('/lists/:id', h(async (req, res) => {
  await q('UPDATE lists SET hidden=$1 WHERE id=$2', [Boolean(req.body.hidden), intId(req.params.id)]);
  res.json({ ok: true });
}));
r.delete('/lists/:id', h(async (req, res) => {
  await q('DELETE FROM lists WHERE id=$1', [intId(req.params.id)]);
  res.json({ ok: true });
}));

// --- Жалобы ---
r.get('/reports', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT rp.*, u.nick AS reporter FROM reports rp JOIN users u ON u.id=rp.reporter_id
     ORDER BY (rp.status='new') DESC, rp.created_at DESC LIMIT 100`);
  res.json({ items: rows });
}));
r.patch('/reports/:id', h(async (req, res) => {
  await q("UPDATE reports SET status='closed' WHERE id=$1", [intId(req.params.id)]);
  res.json({ ok: true });
}));

// --- Обращения из формы обратной связи ---
r.get('/feedback', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT * FROM feedback ORDER BY (status='Решено'), created_at DESC LIMIT 200`);
  res.json({ items: rows });
}));
r.patch('/feedback/:id', h(async (req, res) => {
  if (!FEEDBACK_STATUSES.includes(req.body.status)) fail(400, 'Неверный статус');
  await q('UPDATE feedback SET status=$1 WHERE id=$2', [req.body.status, intId(req.params.id)]);
  res.json({ ok: true });
}));

// --- Пользователи ---
r.get('/users', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT u.id,u.nick,u.email,u.role,u.banned,u.created_at,
            (SELECT COUNT(*)::int FROM library l WHERE l.user_id=u.id) AS games
     FROM users u ORDER BY u.id`);
  res.json({ items: rows });
}));
r.patch('/users/:id', h(async (req, res) => {
  const id = intId(req.params.id);
  if (id === req.user.id) fail(400, 'Нельзя заблокировать самого себя');
  await q("UPDATE users SET banned=$1 WHERE id=$2 AND role<>'admin'", [Boolean(req.body.banned), id]);
  res.json({ ok: true });
}));

export default r;
