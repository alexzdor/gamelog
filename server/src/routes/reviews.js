import { Router } from 'express';
import { q } from '../db.js';
import { requireAuth } from '../auth.js';
import { h, fail, intId, str } from '../util.js';

const r = Router();
r.use(requireAuth);

// Рецензия / заметка (приватная или публичная)
r.put('/:gameId', h(async (req, res) => {
  const gameId = intId(req.params.gameId);
  const body = str(req.body.body, { min: 1, max: 5000, name: 'Текст' });
  const isPublic = Boolean(req.body.isPublic);
  const game = await q('SELECT 1 FROM games WHERE id=$1', [gameId]);
  if (!game.rowCount) fail(404, 'Игра не найдена');
  const { rows } = await q(
    `INSERT INTO reviews (user_id,game_id,body,is_public) VALUES ($1,$2,$3,$4)
     ON CONFLICT (user_id,game_id) DO UPDATE SET body=$3,is_public=$4 RETURNING *`,
    [req.user.id, gameId, body, isPublic]
  );
  res.json({ review: rows[0] });
}));

r.delete('/:gameId', h(async (req, res) => {
  await q('DELETE FROM reviews WHERE user_id=$1 AND game_id=$2', [req.user.id, intId(req.params.gameId)]);
  res.json({ ok: true });
}));

// Жалоба на публичную рецензию или список
r.post('/report', h(async (req, res) => {
  const type = req.body.type;
  if (!['review', 'list'].includes(type)) fail(400, 'Неверный тип');
  const id = intId(req.body.id);
  const reason = str(req.body.reason, { min: 3, max: 500, name: 'Причина' });
  await q('INSERT INTO reports (reporter_id,target_type,target_id,reason) VALUES ($1,$2,$3,$4)', [req.user.id, type, id, reason]);
  res.status(201).json({ ok: true });
}));

export default r;
