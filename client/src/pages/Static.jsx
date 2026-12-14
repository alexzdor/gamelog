import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Field, Msg } from '../ui.jsx';

export function About() {
  return (
    <div className="prose">
      <h1>О проекте</h1>
      <p>GameLog — сервис учёта игровой коллекции и прохождения игр. Он помогает вести личную библиотеку, отмечать прогресс, оценивать игры и делиться подборками с друзьями.</p>
      <h2>Что можно делать</h2>
      <ul>
        <li>искать игры в <Link to="/catalog">каталоге</Link> и фильтровать их по жанру, платформе, году и сложности;</li>
        <li>вести библиотеку со статусами «Играю», «Пройдено», «Брошено», «В планах» и «Пройдено на 100%»;</li>
        <li>указывать платформу, даты, часы, ставить оценки от 1 до 10 и писать заметки;</li>
        <li>смотреть <Link to="/stats">статистику</Link>: пройденные игры, любимые жанры, среднюю оценку и общее время;</li>
        <li>создавать публичные и приватные <Link to="/lists">списки</Link> игр;</li>
        <li>добавлять друзей, смотреть их активность и сравнивать библиотеки.</li>
      </ul>
      <p>Нашли ошибку или хотите предложить идею? Напишите нам через <Link to="/contacts">форму обратной связи</Link>.</p>
    </div>
  );
}

export function Contacts() {
  const empty = { name: '', email: '', subject: '', message: '' };
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setMsg({});
    try { await api.post('/feedback', f); setF(empty); setMsg({ ok: 'Спасибо! Сообщение отправлено, мы скоро ответим.' }); }
    catch (x) { setMsg({ error: x }); }
  };
  return (
    <form className="card pad form narrow" onSubmit={submit}>
      <h1>Обратная связь</h1>
      <Field label="Имя"><input value={f.name} onChange={set('name')} required maxLength={80} /></Field>
      <Field label="Email"><input type="email" value={f.email} onChange={set('email')} required /></Field>
      <Field label="Тема"><input value={f.subject} onChange={set('subject')} required maxLength={150} /></Field>
      <Field label="Сообщение"><textarea rows="5" value={f.message} onChange={set('message')} required minLength={5} maxLength={3000} /></Field>
      <Msg {...msg} />
      <button className="btn btn-block">Отправить</button>
    </form>
  );
}
