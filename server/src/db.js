import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// DATE -> строка YYYY-MM-DD (без сдвига часовых поясов), NUMERIC -> число
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1700, (v) => parseFloat(v));

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const rawUrl = process.env.DATABASE_URL || 'postgresql://gamelog:gamelog@localhost:5432/gamelog';
// Облачные базы (Neon, Render и др.) требуют SSL: включаем, если он указан в адресе или в PGSSL=true
const parsed = new URL(rawUrl);
const useSsl =
  process.env.PGSSL === 'true' || ['require', 'verify-full', 'verify-ca'].includes(parsed.searchParams.get('sslmode'));
parsed.searchParams.delete('sslmode');
parsed.searchParams.delete('channel_binding');

export const pool = new pg.Pool({
  connectionString: parsed.toString(),
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

export const q = (text, params) => pool.query(text, params);

export async function initDb() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(sql);
}
