import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { initDb } from './db.js';
import { seed } from './seed.js';
import { loadUser } from './auth.js';
import authRoutes from './routes/auth.js';
import gamesRoutes from './routes/games.js';
import libraryRoutes from './routes/library.js';
import reviewsRoutes from './routes/reviews.js';
import statsRoutes from './routes/stats.js';
import listsRoutes from './routes/lists.js';
import feedbackRoutes from './routes/feedback.js';
import adminRoutes from './routes/admin.js';
import friendsRoutes from './routes/friends.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // за прокси хостинга (корректный IP для ограничения запросов)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'img-src': ["'self'", 'data:', 'https:'],
        'upgrade-insecure-requests': null,
      },
    },
  })
);
app.use(express.json({ limit: '100kb' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));
app.use('/api', loadUser);

app.use('/api/auth', authRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/lists', listsRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', friendsRoutes); // /friends, /feed, /users/:nick — монтируется последним

app.use('/api', (_req, res) => res.status(404).json({ error: 'Не найдено' }));

// Раздача собранного фронтенда
const clientDir = process.env.CLIENT_DIR || path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDir)) {
  app.use(express.static(clientDir));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDir, 'index.html')));
}

app.use((err, _req, res, _next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.code === '23505') return res.status(409).json({ error: 'Такая запись уже существует' });
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

const port = process.env.PORT || 3000;
(async () => {
  for (let i = 0; i < 20; i++) {
    try {
      await initDb();
      break;
    } catch (e) {
      if (i === 19) throw e;
      console.log('Ожидание базы данных…', e.code || e.message);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  await seed();
  app.listen(port, () => console.log(`GameLog запущен: http://localhost:${port}`));
})();
