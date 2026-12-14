import { Router } from 'express';
import { q } from '../db.js';
import { requireAuth } from '../auth.js';
import { h, fail, intId, optDate, str, STATUSES } from '../util.js';

const r = Router();
r.use(requireAuth);

async function addEvent(userId, gameId, type, payload) {
  await q('INSERT INTO feed_events (user_id,game_id,type,payload) VALUES ($1,$2,$3,$4)', [userId, gameId, type, payload]);
}

// Личная библиотека
r.get('/', h(async (req, res) => {
  const params = [req.user.id];
  let where = 'l.user_id=$1';
  if (req.query.status) { params.push(req.query.status); where += ' AND l.status=$2'; }
  const { rows } = await q(
    `SELECT l.*, g.title, g.genre, g.year, g.cover_url, g.platforms
     FROM library l JOIN games g ON g.id=l.game_id WHERE ${where} ORDER BY l.updated_at DESC`,
    params
  );
  res.json({ items: rows });
}));

// Добавить игру или изменить запись (статус, платформа, даты, часы, оценка)
r.put('/:gameId', h(async (req, res) => {
  const gameId = intId(req.params.gameId);
  const b = req.body;
  if (!STATUSES.includes(b.status)) fail(400, 'Неверный статус прохождения');
  const startedAt = optDate(b.startedAt, 'Дата начала');
  const finishedAt = optDate(b.finishedAt, 'Дата окончания');
  if (startedAt && finishedAt && finishedAt < startedAt) fail(400, 'Дата окончания раньше даты начала');
  const hours = b.hours === '' || b.hours == null ? 0 : Number(b.hours);
  if (!(hours >= 0 && hours <= 99999)) fail(400, 'Часы: число от 0 до 99999');
  let rating = b.rating === '' || b.rating == null ? null : Number(b.rating);
  if (rating !== null && !(Number.isInteger(rating) && rating >= 1 && rating <= 10)) fail(400, 'Оценка: целое число от 1 до 10');
  const platform = b.platform ? str(b.platform, { max: 30, name: 'Платформа' }) : null;

  const game = await q('SELECT id,platforms FROM games WHERE id=$1', [gameId]);
  if (!game.rows[0]) fail(404, 'Игра не найдена');
  const prev = (await q('SELECT status,rating FROM library WHERE user_id=$1 AND game_id=$2', [req.user.id, gameId])).rows[0];

  const { rows } = await q(
    `INSERT INTO library (user_id,game_id,status,platform,started_at,finished_at,hours,rating)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (user_id,game_id) DO UPDATE SET status=$3,platform=$4,started_at=$5,
       finished_at=$6,hours=$7,rating=$8,updated_at=now() RETURNING *`,
    [req.user.id, gameId, b.status, platform, startedAt, finishedAt, hours, rating]
  );
  // События для ленты друзей
  if (!prev) await addEvent(req.user.id, gameId, 'added', b.status);
  else if (prev.status !== b.status) await addEvent(req.user.id, gameId, 'status', b.status);
  if (rating !== null && prev?.rating !== rating) await addEvent(req.user.id, gameId, 'rated', String(rating));
  res.json({ entry: rows[0] });
}));

r.delete('/:gameId', h(async (req, res) => {
  await q('DELETE FROM library WHERE user_id=$1 AND game_id=$2', [req.user.id, intId(req.params.gameId)]);
  res.json({ ok: true });
}));

export default r;
