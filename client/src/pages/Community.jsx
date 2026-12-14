import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Field, Loading, Msg, fmtDate, useFetch } from '../ui.jsx';
import { Charts, StatCards } from './Stats.jsx';

const EVENT = {
  added: (e) => `добавил(а) в библиотеку «${e.title}» (${e.payload})`,
  status: (e) => `сменил(а) статус «${e.title}» на «${e.payload}»`,
  rated: (e) => `оценил(а) «${e.title}» на ${e.payload}/10`,
};

export function Community() {
  const { user, setUser } = useAuth();
  const friends = useFetch('/friends');
  const feed = useFetch('/feed');
  const [ident, setIdent] = useState('');
  const [msg, setMsg] = useState({});

  const add = async (e) => {
    e.preventDefault();
    setMsg({});
    try { await api.post('/friends', { identifier: ident }); setIdent(''); setMsg({ ok: 'Друг добавлен' }); friends.reload(); feed.reload(); }
    catch (x) { setMsg({ error: x }); }
  };
  const toggle = async () => {
    const d = await api.patch('/auth/me', { notify: !user.notify });
    setUser(d.user); feed.reload();
  };

  return (
    <div>
      <h1>Сообщество</h1>
      <div className="layout-side">
        <aside>
          <form className="card pad form" onSubmit={add}>
            <h3>Добавить друга</h3>
            <Field label="Ник или email"><input value={ident} onChange={(e) => setIdent(e.target.value)} required /></Field>
            <Msg {...msg} />
            <button className="btn">Добавить</button>
          </form>
          <div className="card pad">
            <h3>Друзья</h3>
            {friends.loading && !friends.data ? <Loading /> : friends.data?.items.length === 0 ? <p className="muted">Друзей пока нет.</p> : (
              <ul className="plain">
                {friends.data?.items.map((f) => (
                  <li key={f.id} className="row-between">
                    <span><Link to={`/user/${f.nick}`}>{f.nick}</Link> <span className="muted small">· {f.completed}/{f.games}</span></span>
                    <span className="actions">
                      <Link to={`/community/compare/${f.nick}`} className="link-btn">Сравнить</Link>
                      <button className="link-btn" onClick={async () => { await api.del(`/friends/${f.id}`); friends.reload(); feed.reload(); }}>Удалить</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
        <section>
          <div className="row-between">
            <h2>Лента активности</h2>
            <label className="check"><input type="checkbox" checked={user.notify} onChange={toggle} /> Показывать ленту</label>
          </div>
          {feed.data && !feed.data.enabled ? <p className="muted">Лента отключена в ваших настройках.</p> :
            feed.data?.items.length === 0 ? <p className="muted">Пока нет событий. Добавьте друзей — и здесь появится, во что они играют.</p> : (
              <ul className="plain feed">
                {feed.data?.items.map((e) => (
                  <li key={e.id} className="card pad">
                    <b><Link to={`/user/${e.nick}`}>{e.nick}</Link></b> {EVENT[e.type]?.(e)}
                    <div className="muted small">{fmtDate(e.created_at)}</div>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </div>
  );
}

export function Compare() {
  const { nick } = useParams();
  const { data, error, loading } = useFetch(`/friends/${encodeURIComponent(nick)}/compare`);
  if (loading && !data) return <Loading />;
  if (error) return <div><Msg error={error} /><Link to="/community">← Назад</Link></div>;
  const Row = ({ label, a, b }) => <tr><td>{label}</td><td>{a ?? '—'}</td><td>{b ?? '—'}</td></tr>;
  return (
    <div>
      <p className="muted small"><Link to="/community">Сообщество</Link> / сравнение</p>
      <h1>Вы и {data.friend.nick}</h1>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th /><th>Вы</th><th>{data.friend.nick}</th></tr></thead>
          <tbody>
            <Row label="Игр в библиотеке" a={data.me.total} b={data.them.total} />
            <Row label="Пройдено" a={data.me.completed} b={data.them.completed} />
            <Row label="Средняя оценка" a={data.me.avgRating} b={data.them.avgRating} />
            <Row label="Часов" a={data.me.hours} b={data.them.hours} />
            <Row label="Любимый жанр" a={data.me.topGenre} b={data.them.topGenre} />
          </tbody>
        </table>
      </div>
      <h2>Общие игры ({data.common.length})</h2>
      {data.common.length === 0 ? <p className="muted">Пока нет общих игр.</p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Игра</th><th>Ваш статус</th><th>Ваша оценка</th><th>Статус друга</th><th>Оценка друга</th></tr></thead>
            <tbody>
              {data.common.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/games/${c.id}`}>{c.title}</Link></td>
                  <td>{c.my_status}</td><td>{c.my_rating ?? '—'}</td>
                  <td>{c.friend_status}</td><td>{c.friend_rating ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function UserProfile() {
  const { nick } = useParams();
  const { data, error, loading } = useFetch(`/users/${encodeURIComponent(nick)}`);
  if (loading && !data) return <Loading />;
  if (error) return <Msg error={error} />;
  return (
    <div>
      <h1>{data.user.nick}</h1>
      <p className="muted">На сайте с {fmtDate(data.user.created_at)}</p>
      {data.stats ? (
        <><StatCards s={data.stats} /><div className="spacer" /><Charts s={data.stats} /></>
      ) : <p className="muted">Статистика видна только друзьям.</p>}
      <h2>Публичные списки</h2>
      {data.lists.length === 0 ? <p className="muted">Нет публичных списков.</p> : (
        <div className="grid grid-3">
          {data.lists.map((l) => (
            <Link key={l.id} to={`/lists/${l.id}`} className="card pad quick"><b>{l.title}</b><span className="muted small">{l.games} игр</span></Link>
          ))}
        </div>
      )}
    </div>
  );
}
