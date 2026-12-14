export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const fail = (status, msg) => {
  throw new HttpError(status, msg);
};
// Обёртка для async-обработчиков: ошибки уходят в общий обработчик
export const h = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const STATUSES = ['Играю', 'Пройдено', 'Брошено', 'В планах', 'Пройдено на 100%'];
export const DONE = ['Пройдено', 'Пройдено на 100%'];
export const DIFFICULTIES = ['Лёгкая', 'Средняя', 'Высокая'];
export const FEEDBACK_STATUSES = ['Новое', 'В работе', 'Решено'];

export function str(v, { min = 0, max = 255, name = 'Поле' } = {}) {
  const s = (v ?? '').toString().trim();
  if (s.length < min) fail(400, `${name}: значение слишком короткое`);
  if (s.length > max) fail(400, `${name}: значение слишком длинное (максимум ${max})`);
  return s;
}
export function optStr(v, opts) {
  const s = (v ?? '').toString().trim();
  return s ? str(s, opts) : null;
}
export function optDate(v, name = 'Дата') {
  if (v === null || v === undefined || v === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) fail(400, `${name}: неверный формат даты`);
  return v;
}
export function intId(v) {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) fail(400, 'Неверный идентификатор');
  return n;
}
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
