import { Router } from 'express';
import { q } from '../db.js';
import { requireAuth } from '../auth.js';
import { h, DONE } from '../util.js';

export async function computeStats(userId) {
  const t = (await q(
    `SELECT COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = ANY($2))::int AS completed,
            ROUND(AVG(rating)::numeric,1) AS avg_rating,
            COALESCE(SUM(hours),0)::float AS hours
     FROM library WHERE user_id=$1`,
    [userId, DONE]
  )).rows[0];
  const genres = (await q(
    `SELECT g.genre AS name, COUNT(*)::int AS value
     FROM library l JOIN games g ON g.id=l.game_id
     WHERE l.user_id=$1 AND l.status <> 'В планах'
     GROUP BY g.genre ORDER BY value DESC, name`,
    [userId]
  )).rows;
  const years = (await q(
    `SELECT EXTRACT(YEAR FROM finished_at)::int AS year, COUNT(*)::int AS value
     FROM library WHERE user_id=$1 AND status = ANY($2) AND finished_at IS NOT NULL
     GROUP BY 1 ORDER BY 1`,
    [userId, DONE]
  )).rows;
  const byStatus = (await q(
    'SELECT status, COUNT(*)::int AS value FROM library WHERE user_id=$1 GROUP BY status',
    [userId]
  )).rows;
  return {
    total: t.total,
    completed: t.completed,
    avgRating: t.avg_rating,
    hours: t.hours,
    topGenre: genres[0]?.name ?? null,
    genres,
    years,
    byStatus,
  };
}

const r = Router();
r.get('/me', requireAuth, h(async (req, res) => res.json(await computeStats(req.user.id))));
export default r;
