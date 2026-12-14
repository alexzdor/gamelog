import { Router } from 'express';
import { q } from '../db.js';
import { requireAuth } from '../auth.js';
import { computeStats } from './stats.js';
import { h, fail, intId, str, DONE } from '../util.js';

const r = Router();

// Публичный профиль: статистика видна только друзьям
r.get('/users/:nick', h(async (req, res) => {
  const { rows } = await q('SELECT id,nick,created_at FROM users WHERE lower(nick)=lower($1) AND NOT banned', [req.params.nick]);
  const u = rows[0];
  if (!u) fail(404, 'Пользователь не найден');
  let isFriend = false;
  if (req.user) {
    isFriend = req.user.id === u.id ||
      (await q('SELECT 1 FROM friendships WHERE user_id=$1 AND friend_id=$2', [req.user.id, u.id])).rowCount > 0;
  }
  const lists = await q(
    `SELECT l.id,l.title,(SELECT COUNT(*)::int FROM list_games lg WHERE lg.list_id=l.id) AS games
     FROM lists l WHERE l.user_id=$1 AND l.is_public AND NOT l.hidden ORDER BY l.created_at DESC`,
    [u.id]
  );
  res.json({
    user: { nick: u.nick, created_at: u.created_at },
    isFriend,
    stats: isFriend ? await computeStats(u.id) : null,
    lists: lists.rows,
  });
}));

r.use(requireAuth);

r.get('/friends', h(async (req, res) => {
  const { rows } = await q(
    `SELECT u.id, u.nick,
            (SELECT COUNT(*)::int FROM library l WHERE l.user_id=u.id) AS games,
            (SELECT COUNT(*)::int FROM library l WHERE l.user_id=u.id AND l.status = ANY($2)) AS completed
     FROM friendships f JOIN users u ON u.id=f.friend_id
     WHERE f.user_id=$1 AND NOT u.banned ORDER BY u.nick`,
    [req.user.id, DONE]
  );
  res.json({ items: rows });
}));

// Добавить друга по нику или email (связь взаимная)
r.post('/friends', h(async (req, res) => {
  const ident = str(req.body.identifier, { min: 1, max: 120, name: 'Ник или email' });
  const { rows } = await q(
    'SELECT id FROM users WHERE (lower(nick)=lower($1) OR lower(email)=lower($1)) AND NOT banned', [ident]);
  if (!rows[0]) fail(404, 'Пользователь не найден');
  if (rows[0].id === req.user.id) fail(400, 'Нельзя добавить самого себя');
  await q(
    `INSERT INTO friendships (user_id,friend_id) VALUES ($1,$2),($2,$1) ON CONFLICT DO NOTHING`,
    [req.user.id, rows[0].id]
  );
  res.status(201).json({ ok: true });
}));

r.delete('/friends/:id', h(async (req, res) => {
  const id = intId(req.params.id);
  await q('DELETE FROM friendships WHERE (user_id=$1 AND friend_id=$2) OR (user_id=$2 AND friend_id=$1)', [req.user.id, id]);
  res.json({ ok: true });
}));

// Лента активности друзей (можно отключить в настройках)
r.get('/feed', h(async (req, res) => {
  if (!req.user.notify) return res.json({ enabled: false, items: [] });
  const { rows } = await q(
    `SELECT e.id, e.type, e.payload, e.created_at, u.nick, g.id AS game_id, g.title
     FROM feed_events e JOIN users u ON u.id=e.user_id LEFT JOIN games g ON g.id=e.game_id
     WHERE e.user_id IN (SELECT friend_id FROM friendships WHERE user_id=$1)
     ORDER BY e.created_at DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({ enabled: true, items: rows });
}));

// Сравнение своей библиотеки с библиотекой друга
r.get('/friends/:nick/compare', h(async (req, res) => {
  const f = (await q(
    `SELECT u.id,u.nick FROM users u JOIN friendships fr ON fr.friend_id=u.id
     WHERE lower(u.nick)=lower($1) AND fr.user_id=$2`, [req.params.nick, req.user.id])).rows[0];
  if (!f) fail(404, 'Этот пользователь не в вашем списке друзей');
  const common = await q(
    `SELECT g.id, g.title, a.status AS my_status, a.rating AS my_rating,
            b.status AS friend_status, b.rating AS friend_rating
     FROM library a JOIN library b ON a.game_id=b.game_id JOIN games g ON g.id=a.game_id
     WHERE a.user_id=$1 AND b.user_id=$2 ORDER BY g.title`,
    [req.user.id, f.id]
  );
  res.json({
    friend: { nick: f.nick },
    me: await computeStats(req.user.id),
    them: await computeStats(f.id),
    common: common.rows,
  });
}));

export default r;
