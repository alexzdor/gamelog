import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Field, Loading, Msg, Pager, Tabs, fmtDate, useFetch } from '../ui.jsx';

const FB_STATUSES = ['Новое', 'В работе', 'Решено'];
const EMPTY = { title: '', platforms: '', genre: '', year: new Date().getFullYear(), difficulty: 'Средняя', cover_url: '', description: '', developer: '', publisher: '', requirements: '' };

function GamesAdmin() {
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const { data, loading, reload } = useFetch(`/games?sort=title&limit=12&page=${page}&q=${encodeURIComponent(search)}`);
  const [form, setForm] = useState(null); // null = форма закрыта
  const [err, setErr] = useState(null);

  const edit = (g) => setForm({ ...EMPTY, ...g, platforms: g.platforms.join(', '), cover_url: g.cover_url || '', description: g.description || '', developer: g.developer || '', publisher: g.publisher || '', requirements: g.requirements || '' });
  const save = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      form.id ? await api.put(`/games/${form.id}`, form) : await api.post('/games', form);
      setForm(null); reload();
    } catch (x) { setErr(x); }
  };
  const remove = async (g) => {
    if (!window.confirm(`Удалить игру «${g.title}»? Она пропадёт из всех библиотек и списков.`)) return;
    await api.del(`/games/${g.id}`); reload();
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <div className="row-between">
        <form className="actions" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(q); }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию" aria-label="Поиск" />
          <button className="btn btn-ghost">Найти</button>
        </form>
        <button className="btn" onClick={() => setForm({ ...EMPTY })}>+ Добавить игру</button>
      </div>
      {form && (
        <form className="card pad form" onSubmit={save}>
          <h3>{form.id ? 'Редактирование игры' : 'Новая игра'}</h3>
          <div className="form-grid">
            <Field label="Название *"><input value={form.title} onChange={set('title')} required maxLength={150} /></Field>
            <Field label="Жанр *"><input value={form.genre} onChange={set('genre')} required maxLength={50} /></Field>
            <Field label="Платформы * (через запятую)"><input value={form.platforms} onChange={set('platforms')} required placeholder="PC, PS5, Switch" /></Field>
            <Field label="Год выхода *"><input type="number" value={form.year} onChange={set('year')} required min="1970" max="2100" /></Field>
            <Field label="Сложность">
              <select value={form.difficulty} onChange={set('difficulty')}>{['Лёгкая', 'Средняя', 'Высокая'].map((d) => <option key={d}>{d}</option>)}</select>
            </Field>
            <Field label="Обложка (ссылка http/https) *"><input value={form.cover_url} onChange={set('cover_url')} placeholder="https://…" /></Field>
            <Field label="Разработчик"><input value={form.developer} onChange={set('developer')} /></Field>
            <Field label="Издатель"><input value={form.publisher} onChange={set('publisher')} /></Field>
          </div>
          <Field label="Описание"><textarea rows="3" value={form.description} onChange={set('description')} /></Field>
          <Field label="Системные требования"><textarea rows="2" value={form.requirements} onChange={set('requirements')} /></Field>
          <p className="muted small">* Обложка можно оставить пустой — тогда будет показана цветная заглушка.</p>
          <Msg error={err} />
          <div className="actions"><button className="btn">Сохранить</button><button type="button" className="btn btn-ghost" onClick={() => { setForm(null); setErr(null); }}>Отмена</button></div>
        </form>
      )}
      {loading && !data ? <Loading /> : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Название</th><th>Жанр</th><th>Платформы</th><th>Год</th><th /></tr></thead>
              <tbody>
                {data?.items.map((g) => (
                  <tr key={g.id}>
                    <td><Link to={`/games/${g.id}`}>{g.title}</Link></td><td>{g.genre}</td><td>{g.platforms.join(', ')}</td><td>{g.year}</td>
                    <td className="actions"><button className="link-btn" onClick={() => edit(g)}>Править</button><button className="link-btn" onClick={() => remove(g)}>Удалить</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data && <Pager page={data.page} pages={data.pages} onChange={setPage} />}
        </>
      )}
    </div>
  );
}

function Moderation() {
  const reviews = useFetch('/admin/reviews');
  const lists = useFetch('/admin/lists');
  const reports = useFetch('/admin/reports');
  const act = async (fn, ...r) => { await fn(); r.forEach((x) => x.reload()); };
  return (
    <div>
      <h2>Жалобы</h2>
      {reports.data?.items.length === 0 ? <p className="muted">Жалоб нет.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Дата</th><th>От</th><th>Объект</th><th>Причина</th><th>Статус</th><th /></tr></thead>
          <tbody>
            {reports.data?.items.map((r) => (
              <tr key={r.id}>
                <td>{fmtDate(r.created_at)}</td><td>{r.reporter}</td>
                <td>{r.target_type === 'review' ? `рецензия #${r.target_id}` : <Link to={`/lists/${r.target_id}`}>список #{r.target_id}</Link>}</td>
                <td>{r.reason}</td><td>{r.status === 'new' ? 'Новая' : 'Закрыта'}</td>
                <td>{r.status === 'new' && <button className="link-btn" onClick={() => act(() => api.patch(`/admin/reports/${r.id}`), reports)}>Закрыть</button>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <h2>Публичные рецензии</h2>
      {reviews.data?.items.length === 0 ? <p className="muted">Нет рецензий.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>#</th><th>Игра</th><th>Автор</th><th>Текст</th><th /></tr></thead>
          <tbody>
            {reviews.data?.items.map((r) => (
              <tr key={r.id} className={r.hidden ? 'dim' : ''}>
                <td>{r.id}</td><td>{r.title}</td><td>{r.nick}</td><td>{r.body.slice(0, 120)}</td>
                <td className="actions">
                  <button className="link-btn" onClick={() => act(() => api.patch(`/admin/reviews/${r.id}`, { hidden: !r.hidden }), reviews)}>{r.hidden ? 'Показать' : 'Скрыть'}</button>
                  <button className="link-btn" onClick={() => window.confirm('Удалить рецензию?') && act(() => api.del(`/admin/reviews/${r.id}`), reviews)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <h2>Публичные списки</h2>
      {lists.data?.items.length === 0 ? <p className="muted">Нет списков.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>#</th><th>Название</th><th>Автор</th><th /></tr></thead>
          <tbody>
            {lists.data?.items.map((l) => (
              <tr key={l.id} className={l.hidden ? 'dim' : ''}>
                <td>{l.id}</td><td><Link to={`/lists/${l.id}`}>{l.title}</Link></td><td>{l.nick}</td>
                <td className="actions">
                  <button className="link-btn" onClick={() => act(() => api.patch(`/admin/lists/${l.id}`, { hidden: !l.hidden }), lists)}>{l.hidden ? 'Показать' : 'Скрыть'}</button>
                  <button className="link-btn" onClick={() => window.confirm('Удалить список?') && act(() => api.del(`/admin/lists/${l.id}`), lists)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </div>
  );
}

function FeedbackAdmin() {
  const { data, loading, reload } = useFetch('/admin/feedback');
  if (loading && !data) return <Loading />;
  if (!data.items.length) return <p className="muted">Обращений пока нет.</p>;
  return (
    <div className="grid grid-2">
      {data.items.map((f) => (
        <div className="card pad" key={f.id}>
          <div className="row-between"><b>{f.subject}</b><span className="tag">{f.status}</span></div>
          <p className="muted small">{f.name} · <a href={`mailto:${f.email}`}>{f.email}</a> · {fmtDate(f.created_at)}</p>
          <p>{f.message}</p>
          <div className="actions">
            {FB_STATUSES.filter((s) => s !== f.status).map((s) => (
              <button key={s} className="btn btn-ghost" onClick={async () => { await api.patch(`/admin/feedback/${f.id}`, { status: s }); reload(); }}>→ {s}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function UsersAdmin() {
  const { data, loading, reload } = useFetch('/admin/users');
  if (loading && !data) return <Loading />;
  return (
    <div className="table-wrap"><table className="table">
      <thead><tr><th>Ник</th><th>Email</th><th>Роль</th><th>Игр</th><th>Регистрация</th><th /></tr></thead>
      <tbody>
        {data.items.map((u) => (
          <tr key={u.id} className={u.banned ? 'dim' : ''}>
            <td>{u.nick}</td><td>{u.email}</td><td>{u.role}</td><td>{u.games}</td><td>{fmtDate(u.created_at)}</td>
            <td>{u.role !== 'admin' && <button className="link-btn" onClick={async () => { await api.patch(`/admin/users/${u.id}`, { banned: !u.banned }); reload(); }}>{u.banned ? 'Разблокировать' : 'Заблокировать'}</button>}</td>
          </tr>
        ))}
      </tbody>
    </table></div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('games');
  const ov = useFetch('/admin/overview').data;
  return (
    <div>
      <h1>Админ-панель</h1>
      {ov && (
        <div className="grid grid-4">
          <div className="card pad"><div className="muted small">Пользователей</div><div className="big">{ov.users}</div></div>
          <div className="card pad"><div className="muted small">Игр в каталоге</div><div className="big">{ov.games}</div></div>
          <div className="card pad"><div className="muted small">Новых обращений</div><div className="big">{ov.newFeedback}</div></div>
          <div className="card pad"><div className="muted small">Новых жалоб</div><div className="big">{ov.newReports}</div></div>
        </div>
      )}
      <div className="spacer" />
      <Tabs value={tab} onChange={setTab} items={[['games', 'Каталог игр'], ['moderation', 'Модерация'], ['feedback', 'Обращения'], ['users', 'Пользователи']]} />
      {tab === 'games' && <GamesAdmin />}
      {tab === 'moderation' && <Moderation />}
      {tab === 'feedback' && <FeedbackAdmin />}
      {tab === 'users' && <UsersAdmin />}
    </div>
  );
}
