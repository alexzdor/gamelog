import { Router } from 'express';
import { q } from '../db.js';
import { requireAuth } from '../auth.js';
import { h, fail, intId, str, optStr } from '../util.js';

const r = Router();

export const TEMPLATES = {
  best_of_year: { title: 'Лучшие игры года', description: 'Игры, которые запомнились больше всего' },
  short_evening: { title: 'Короткие игры на вечер', description: 'Проходятся за один-два вечера' },
  coop: { title: 'Игры для кооператива', description: 'Во что поиграть вместе с друзьями' },
};

r.get('/templates', (_req, res) =>
  res.json({ items: Object.entries(TEMPLATES).map(([key, v]) => ({ key, ...v })) }));

// Публичные списки всех пользователей
r.get('/public', h(async (_req, res) => {
  const { rows } = await q(
    `SELECT l.id, l.title, l.description, l.created_at, u.nick,
            (SELECT COUNT(*)::int FROM list_games lg WHERE lg.list_id=l.id) AS games
     FROM lists l JOIN users u ON u.id=l.user_id
     WHERE l.is_public AND NOT l.hidden AND NOT u.banned
     ORDER BY l.created_at DESC LIMIT 60`
  );
  res.json({ items: rows });
}));

r.get('/mine', requireAuth, h(async (req, res) => {
  const { rows } = await q(
    `SELECT l.id, l.title, l.description, l.is_public, l.hidden,
            (SELECT COUNT(*)::int FROM list_games lg WHERE lg.list_id=l.id) AS games
     FROM lists l WHERE l.user_id=$1 ORDER BY l.created_at DESC`,
    [req.user.id]
  );
  res.json({ items: rows });
}));

// Просмотр списка: владелец видит всегда, остальные — только публичные
r.get('/:id', h(async (req, res) => {
  const id = intId(req.params.id);
  const { rows } = await q(
    `SELECT l.*, u.nick FROM lists l JOIN users u ON u.id=l.user_id WHERE l.id=$1`, [id]);
  const l = rows[0];
  const isOwner = req.user && req.user.id === l?.user_id;
  if (!l || (!isOwner && (!l.is_public || l.hidden))) fail(404, 'Список не найден');
  const games = await q(
    `SELECT g.id, g.title, g.genre, g.year, g.platforms, g.cover_url
     FROM list_games lg JOIN games g ON g.id=lg.game_id WHERE lg.list_id=$1 ORDER BY lg.added_at`,
    [id]
  );
  res.json({ list: { ...l, isOwner: Boolean(isOwner) }, games: games.rows });
}));

r.use(requireAuth);

async function ownList(req) {
  const id = intId(req.params.id);
  const { rows } = await q('SELECT * FROM lists WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  if (!rows[0]) fail(404, 'Список не найден');
  return rows[0];
}

r.post('/', h(async (req, res) => {
  let { title, description } = req.body;
  if (req.body.template) {
    const t = TEMPLATES[req.body.template];
    if (!t) fail(400, 'Неизвестный шаблон');
    title = title || t.title;
    description = description || t.description;
  }
  const { rows } = await q(
    'INSERT INTO lists (user_id,title,description,is_public) VALUES ($1,$2,$3,$4) RETURNING *',
    [req.user.id, str(title, { min: 1, max: 100, name: 'Название' }),
     optStr(description, { max: 1000, name: 'Описание' }), Boolean(req.body.isPublic)]
  );
  res.status(201).json({ list: rows[0] });
}));

r.put('/:id', h(async (req, res) => {
  await ownList(req);
  const { rows } = await q(
    'UPDATE lists SET title=$1,description=$2,is_public=$3 WHERE id=$4 RETURNING *',
    [str(req.body.title, { min: 1, max: 100, name: 'Название' }),
     optStr(req.body.description, { max: 1000, name: 'Описание' }),
     Boolean(req.body.isPublic), intId(req.params.id)]
  );
  res.json({ list: rows[0] });
}));

r.delete('/:id', h(async (req, res) => {
  await ownList(req);
  await q('DELETE FROM lists WHERE id=$1', [intId(req.params.id)]);
  res.json({ ok: true });
}));

// Одна игра может входить в несколько списков
r.post('/:id/games', h(async (req, res) => {
  await ownList(req);
  const gameId = intId(req.body.gameId);
  const g = await q('SELECT 1 FROM games WHERE id=$1', [gameId]);
  if (!g.rowCount) fail(404, 'Игра не найдена');
  await q('INSERT INTO list_games (list_id,game_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [intId(req.params.id), gameId]);
  res.status(201).json({ ok: true });
}));

r.delete('/:id/games/:gameId', h(async (req, res) => {
  await ownList(req);
  await q('DELETE FROM list_games WHERE list_id=$1 AND game_id=$2', [intId(req.params.id), intId(req.params.gameId)]);
  res.json({ ok: true });
}));

export default r;
