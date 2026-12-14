import { Router } from 'express';
import { q } from '../db.js';
import { requireAdmin } from '../auth.js';
import { h, fail, str, optStr, intId, DIFFICULTIES } from '../util.js';

const r = Router();

const RATING_JOIN = `LEFT JOIN (
  SELECT game_id, ROUND(AVG(rating)::numeric,1) AS avg_rating, COUNT(rating)::int AS votes
  FROM library WHERE rating IS NOT NULL GROUP BY game_id) r ON r.game_id = g.id`;

// Справочники для фильтров
r.get('/meta', h(async (_req, res) => {
  const genres = await q('SELECT DISTINCT genre FROM games ORDER BY genre');
  const platforms = await q('SELECT DISTINCT unnest(platforms) AS p FROM games ORDER BY p');
  const years = await q('SELECT DISTINCT year FROM games ORDER BY year DESC');
  res.json({
    genres: genres.rows.map((x) => x.genre),
    platforms: platforms.rows.map((x) => x.p),
    years: years.rows.map((x) => x.year),
    difficulties: DIFFICULTIES,
  });
}));

// Каталог: поиск, фильтры, сортировка, пагинация
r.get('/', h(async (req, res) => {
  const { q: text, genre, platform, year, difficulty, sort = 'added' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(req.query.limit) || 12));
  const where = [];
  const params = [];
  const add = (sql, v) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };
  if (text) add('g.title ILIKE ?', `%${String(text).slice(0, 100)}%`);
  if (genre) add('g.genre = ?', genre);
  if (platform) add('? = ANY(g.platforms)', platform);
  if (year) add('g.year = ?', parseInt(year) || 0);
  if (difficulty) add('g.difficulty = ?', difficulty);
  const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = {
    added: 'g.created_at DESC, g.id DESC',
    rating: 'r.avg_rating DESC NULLS LAST, g.title',
    title: 'g.title',
  }[sort] || 'g.created_at DESC, g.id DESC';
  const total = (await q(`SELECT COUNT(*)::int AS n FROM games g ${w}`, params)).rows[0].n;
  const { rows } = await q(
    `SELECT g.*, r.avg_rating, r.votes FROM games g ${RATING_JOIN} ${w}
     ORDER BY ${order} LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
    params
  );
  res.json({ items: rows, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

// Карточка игры + публичные рецензии + данные текущего пользователя
r.get('/:id', h(async (req, res) => {
  const id = intId(req.params.id);
  const { rows } = await q(`SELECT g.*, r.avg_rating, r.votes FROM games g ${RATING_JOIN} WHERE g.id=$1`, [id]);
  if (!rows[0]) fail(404, 'Игра не найдена');
  const reviews = await q(
    `SELECT rv.id, rv.body, rv.created_at, u.nick, l.rating
     FROM reviews rv JOIN users u ON u.id = rv.user_id
     LEFT JOIN library l ON l.user_id = rv.user_id AND l.game_id = rv.game_id
     WHERE rv.game_id=$1 AND rv.is_public AND NOT rv.hidden AND NOT u.banned
     ORDER BY rv.created_at DESC LIMIT 50`,
    [id]
  );
  let mine = null;
  if (req.user) {
    const lib = await q('SELECT * FROM library WHERE user_id=$1 AND game_id=$2', [req.user.id, id]);
    const rev = await q('SELECT body, is_public FROM reviews WHERE user_id=$1 AND game_id=$2', [req.user.id, id]);
    mine = { library: lib.rows[0] || null, review: rev.rows[0] || null };
  }
  res.json({ game: rows[0], reviews: reviews.rows, mine });
}));

function readGame(b) {
  const platforms = Array.isArray(b.platforms)
    ? b.platforms.map((p) => str(p, { min: 1, max: 30, name: 'Платформа' }))
    : str(b.platforms, { min: 1, max: 200, name: 'Платформа' }).split(',').map((s) => s.trim()).filter(Boolean);
  if (!platforms.length) fail(400, 'Укажите хотя бы одну платформу');
  const year = parseInt(b.year);
  if (!(year >= 1970 && year <= 2100)) fail(400, 'Год выхода: от 1970 до 2100');
  const difficulty = b.difficulty || 'Средняя';
  if (!DIFFICULTIES.includes(difficulty)) fail(400, 'Неверная сложность');
  const cover = optStr(b.cover_url, { max: 500, name: 'Обложка' });
  if (cover && !/^https?:\/\//i.test(cover)) fail(400, 'Обложка: нужна ссылка http(s)://');
  return [
    str(b.title, { min: 1, max: 150, name: 'Название' }),
    platforms,
    str(b.genre, { min: 1, max: 50, name: 'Жанр' }),
    year,
    difficulty,
    cover,
    optStr(b.description, { max: 5000, name: 'Описание' }),
    optStr(b.developer, { max: 100, name: 'Разработчик' }),
    optStr(b.publisher, { max: 100, name: 'Издатель' }),
    optStr(b.requirements, { max: 2000, name: 'Системные требования' }),
  ];
}

r.post('/', requireAdmin, h(async (req, res) => {
  const { rows } = await q(
    `INSERT INTO games (title,platforms,genre,year,difficulty,cover_url,description,developer,publisher,requirements)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    readGame(req.body)
  );
  res.status(201).json({ game: rows[0] });
}));

r.put('/:id', requireAdmin, h(async (req, res) => {
  const { rows } = await q(
    `UPDATE games SET title=$1,platforms=$2,genre=$3,year=$4,difficulty=$5,cover_url=$6,
       description=$7,developer=$8,publisher=$9,requirements=$10 WHERE id=$11 RETURNING *`,
    [...readGame(req.body), intId(req.params.id)]
  );
  if (!rows[0]) fail(404, 'Игра не найдена');
  res.json({ game: rows[0] });
}));

r.delete('/:id', requireAdmin, h(async (req, res) => {
  const { rowCount } = await q('DELETE FROM games WHERE id=$1', [intId(req.params.id)]);
  if (!rowCount) fail(404, 'Игра не найдена');
  res.json({ ok: true });
}));

export default r;
