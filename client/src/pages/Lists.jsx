import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cover, Field, Loading, Msg, Tabs, useFetch } from '../ui.jsx';

export function Lists() {
  const { user } = useAuth();
  const [picked, setTab] = useState(null);
  const tab = picked ?? (user ? 'mine' : 'public'); // user может загрузиться позже первого рендера
  const mine = useFetch('/lists/mine', Boolean(user));
  const pub = useFetch('/lists/public');
  const tpl = useFetch('/lists/templates').data;
  const [form, setForm] = useState({ title: '', description: '', isPublic: false, template: '' });
  const [err, setErr] = useState(null);

  const create = async (e) => {
    e.preventDefault();
    setErr(null);
    try {
      await api.post('/lists', form);
      setForm({ title: '', description: '', isPublic: false, template: '' });
      mine.reload(); pub.reload();
    } catch (x) { setErr(x); }
  };
  const pickTemplate = (key) => {
    const t = tpl?.items.find((i) => i.key === key);
    setForm({ ...form, template: key, title: t ? t.title : form.title, description: t ? t.description : form.description });
  };

  return (
    <div>
      <h1>Списки и подборки</h1>
      <Tabs value={tab} onChange={setTab} items={[...(user ? [['mine', 'Мои списки']] : []), ['public', 'Публичные списки']]} />
      {tab === 'mine' && user && (
        <>
          <form className="card pad form" onSubmit={create}>
            <h3>Новый список</h3>
            <div className="form-grid">
              <Field label="Шаблон">
                <select value={form.template} onChange={(e) => pickTemplate(e.target.value)}>
                  <option value="">Без шаблона</option>
                  {tpl?.items.map((t) => <option key={t.key} value={t.key}>{t.title}</option>)}
                </select>
              </Field>
              <Field label="Название"><input value={form.title} maxLength={100} required onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            </div>
            <Field label="Описание"><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
            <label className="check"><input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} /> Публичный список</label>
            <Msg error={err} />
            <div className="actions"><button className="btn">Создать</button></div>
          </form>
          {mine.loading && !mine.data ? <Loading /> : (
            <div className="grid grid-3">
              {mine.data?.items.map((l) => (
                <Link key={l.id} to={`/lists/${l.id}`} className="card pad quick">
                  <b>{l.title}</b>
                  <span className="muted small">{l.games} игр · {l.is_public ? (l.hidden ? 'скрыт модератором' : 'публичный') : 'приватный'}</span>
                </Link>
              ))}
              {mine.data?.items.length === 0 && <p className="muted">У вас пока нет списков.</p>}
            </div>
          )}
        </>
      )}
      {tab === 'public' && (
        pub.loading && !pub.data ? <Loading /> : (
          <div className="grid grid-3">
            {pub.data?.items.map((l) => (
              <Link key={l.id} to={`/lists/${l.id}`} className="card pad quick">
                <b>{l.title}</b>
                <span className="muted small">{l.games} игр · автор {l.nick}</span>
              </Link>
            ))}
            {pub.data?.items.length === 0 && <p className="muted">Публичных списков пока нет.</p>}
          </div>
        )
      )}
    </div>
  );
}

export function ListPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch(`/lists/${id}`);
  const [edit, setEdit] = useState(null);
  const [found, setFound] = useState([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState(null);

  if (loading && !data) return <Loading />;
  if (error) return <div><Msg error={error} /><Link to="/lists">← К спискам</Link></div>;
  const { list, games } = data;

  const guard = async (fn) => { setErr(null); try { await fn(); reload(); } catch (e) { setErr(e); } };
  const search = async (e) => {
    e.preventDefault();
    setFound((await api.get(`/games?q=${encodeURIComponent(q)}&limit=6`)).items);
  };

  return (
    <div>
      <p className="muted small"><Link to="/lists">Списки</Link> / {list.title}</p>
      {edit ? (
        <form className="card pad form" onSubmit={(e) => { e.preventDefault(); guard(async () => { await api.put(`/lists/${id}`, edit); setEdit(null); }); }}>
          <Field label="Название"><input value={edit.title} maxLength={100} required onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
          <Field label="Описание"><input value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
          <label className="check"><input type="checkbox" checked={edit.isPublic} onChange={(e) => setEdit({ ...edit, isPublic: e.target.checked })} /> Публичный список</label>
          <div className="actions"><button className="btn">Сохранить</button><button type="button" className="btn btn-ghost" onClick={() => setEdit(null)}>Отмена</button></div>
        </form>
      ) : (
        <div className="row-between">
          <div>
            <h1>{list.title}</h1>
            <p className="muted">{list.description} · автор <Link to={`/user/${list.nick}`}>{list.nick}</Link> · {list.is_public ? 'публичный' : 'приватный'}{list.hidden && ' · скрыт модератором'}</p>
          </div>
          {list.isOwner && (
            <div className="actions">
              <button className="btn btn-ghost" onClick={() => setEdit({ title: list.title, description: list.description, isPublic: list.is_public })}>Изменить</button>
              <button className="btn btn-ghost" onClick={async () => {
                if (!window.confirm('Удалить список?')) return;
                await api.del(`/lists/${id}`); nav('/lists');
              }}>Удалить</button>
            </div>
          )}
        </div>
      )}
      <Msg error={err} />
      {games.length === 0 ? <p className="muted">В списке пока нет игр.</p> : (
        <div className="grid grid-4">
          {games.map((g) => (
            <div key={g.id} className="card game-card">
              <Link to={`/games/${g.id}`}><Cover game={g} /><div className="game-card-title">{g.title}</div></Link>
              <div className="muted small">{g.genre} · {g.year}</div>
              {list.isOwner && <button className="link-btn" onClick={() => guard(() => api.del(`/lists/${id}/games/${g.id}`))}>Убрать</button>}
            </div>
          ))}
        </div>
      )}
      {list.isOwner && (
        <div className="card pad form">
          <h3>Добавить игры</h3>
          <form className="actions" onSubmit={search}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Название игры…" aria-label="Поиск игры" />
            <button className="btn">Найти</button>
          </form>
          {found.map((g) => (
            <div key={g.id} className="row-between">
              <span>{g.title} <span className="muted small">({g.year})</span></span>
              <button className="btn btn-ghost" onClick={() => guard(() => api.post(`/lists/${id}/games`, { gameId: g.id }))}>Добавить</button>
            </div>
          ))}
        </div>
      )}
      {!list.isOwner && user && list.is_public && (
        <button className="link-btn" onClick={async () => {
          const reason = window.prompt('Причина жалобы:');
          if (reason) guard(() => api.post('/reviews/report', { type: 'list', id: Number(id), reason }));
        }}>Пожаловаться на список</button>
      )}
    </div>
  );
}
