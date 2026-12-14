import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Loading, Msg, STATUSES, Tabs, fmtDate, useFetch } from '../ui.jsx';

export default function Library() {
  const { data, error, loading, reload } = useFetch('/library');
  const [tab, setTab] = useState('all');
  const [err, setErr] = useState(null);

  const save = async (it, patch) => {
    setErr(null);
    try {
      await api.put(`/library/${it.game_id}`, {
        status: it.status, platform: it.platform, startedAt: it.started_at, finishedAt: it.finished_at,
        hours: it.hours, rating: it.rating, ...patch,
      });
      reload();
    } catch (e) { setErr(e); }
  };
  const remove = async (it) => {
    if (!window.confirm(`Убрать «${it.title}» из библиотеки?`)) return;
    await api.del(`/library/${it.game_id}`);
    reload();
  };

  if (loading && !data) return <Loading />;
  const items = data?.items || [];
  const count = (s) => items.filter((i) => i.status === s).length;
  const shown = tab === 'all' ? items : items.filter((i) => i.status === tab);

  return (
    <div>
      <h1>Моя библиотека</h1>
      <Msg error={error || err} />
      <Tabs value={tab} onChange={setTab}
        items={[['all', `Все (${items.length})`], ...STATUSES.map((s) => [s, `${s} (${count(s)})`])]} />
      {shown.length === 0 ? (
        <p className="muted">Здесь пока пусто. <Link to="/catalog">Найдите игру в каталоге</Link> и добавьте её.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Игра</th><th>Платформа</th><th>Статус</th><th>Начато</th><th>Закончено</th><th>Часы</th><th>Оценка</th><th /></tr></thead>
            <tbody>
              {shown.map((it) => (
                <tr key={it.id}>
                  <td><Link to={`/games/${it.game_id}`}>{it.title}</Link></td>
                  <td>{it.platform || '—'}</td>
                  <td>
                    <select value={it.status} aria-label="Статус" onChange={(e) => save(it, { status: e.target.value })}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>{fmtDate(it.started_at)}</td>
                  <td>{fmtDate(it.finished_at)}</td>
                  <td>{it.hours}</td>
                  <td>
                    <select value={it.rating ?? ''} aria-label="Оценка" onChange={(e) => save(it, { rating: e.target.value })}>
                      <option value="">—</option>{[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}
                    </select>
                  </td>
                  <td><button className="link-btn" onClick={() => remove(it)}>Убрать</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
