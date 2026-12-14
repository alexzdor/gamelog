import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Field, Msg } from '../ui.jsx';

function useSubmit(action) {
  const nav = useNavigate();
  const loc = useLocation();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError(null); setBusy(true);
    try { await action(); nav(loc.state?.from || '/library', { replace: true }); }
    catch (x) { setError(x); } finally { setBusy(false); }
  };
  return { submit, error, busy };
}

export function Login() {
  const { login } = useAuth();
  const [f, setF] = useState({ identifier: '', password: '' });
  const { submit, error, busy } = useSubmit(() => login(f.identifier, f.password));
  return (
    <form className="card pad form narrow" onSubmit={submit}>
      <h1>Вход</h1>
      <Field label="Ник или email"><input value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} required autoComplete="username" /></Field>
      <Field label="Пароль"><input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required autoComplete="current-password" /></Field>
      <Msg error={error} />
      <button className="btn btn-block" disabled={busy}>Войти</button>
      <p className="muted small">Нет аккаунта? <Link to="/register">Зарегистрируйтесь</Link></p>
    </form>
  );
}

export function Register() {
  const { register } = useAuth();
  const [f, setF] = useState({ nick: '', email: '', password: '' });
  const { submit, error, busy } = useSubmit(() => register(f.nick, f.email, f.password));
  return (
    <form className="card pad form narrow" onSubmit={submit}>
      <h1>Регистрация</h1>
      <Field label="Ник (3–20 символов)"><input value={f.nick} onChange={(e) => setF({ ...f, nick: e.target.value })} required minLength={3} maxLength={20} autoComplete="username" /></Field>
      <Field label="Email"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required autoComplete="email" /></Field>
      <Field label="Пароль (от 6 символов)"><input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={6} autoComplete="new-password" /></Field>
      <Msg error={error} />
      <button className="btn btn-block" disabled={busy}>Создать аккаунт</button>
      <p className="muted small">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </form>
  );
}
