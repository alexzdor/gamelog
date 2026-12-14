import { Router } from 'express';
import { q } from '../db.js';
import { h, fail, str, isEmail } from '../util.js';

const r = Router();

// Форма обратной связи: сообщение сохраняется в БД со статусом «Новое»
r.post('/', h(async (req, res) => {
  const name = str(req.body.name, { min: 1, max: 80, name: 'Имя' });
  const email = str(req.body.email, { min: 5, max: 120, name: 'Email' });
  if (!isEmail(email)) fail(400, 'Введите корректный email');
  const subject = str(req.body.subject, { min: 1, max: 150, name: 'Тема' });
  const message = str(req.body.message, { min: 5, max: 3000, name: 'Сообщение' });
  await q('INSERT INTO feedback (name,email,subject,message) VALUES ($1,$2,$3,$4)', [name, email, subject, message]);
  res.status(201).json({ ok: true });
}));

export default r;
