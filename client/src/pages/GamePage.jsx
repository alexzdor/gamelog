import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Cover, Field, Loading, Msg, STATUSES, fmtDate, useFetch } from '../ui.jsx';

export default function GamePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch(`/games/${id}`);
  const lists = useFetch('/lists/mine', Boolean(user));

  const [lib, setLib] = useState(null);
  const [review, setReview] = useState({ body: '', isPublic: false });
  const [listId, setListId] = useState('');
  const [msg, setMsg] = useState({});

  useEffect(() => {
    if (!data) return;
    const e = data.mine?.library;
    setLib({
      status: e?.status || 'В планах', platform: e?.platform || '',
      startedAt: e?.started_at || '', finishedAt: e?.finished_at || '',
      hours: e?.hours ?? '', rating: e?.rating ?? '',
    });
    setReview({ body: data.mine?.review?.body || '', isPublic: data.mine?.review?.is_public || false });
  }, [data]);

  const run = async (key, fn, okText) => {
    setMsg({});
    try { await fn(); setMsg({ [key]: { ok: okText } }); reload(); }
    catch (e) { setMsg({ [key]: { error: e } }); }
  };

  if (loading && !data) return <Loading />;
  if (error) return <div><Msg error={error} /><Link to="/catalog">← В каталог</Link></div>;
  if (!data || !lib) return null;
  const { game, reviews, mine } = data;
  const setL = (k) => (e) => setLib({ ...lib, [k]: e.target.value });

  return (
    <div>
      <p className="muted small"><Link to="/catalog">Каталог игр</Link> / <Link to={`/catalog?genre=${encodeURIComponent(game.genre)}`}>{game.genre}</Link> / {game.title}</p>
      <div className="game-layout">
        <Cover game={game} className="cover-big" />
        <div>
          <h1>{game.title}</h1>
          <div className="tags">
            <span className="tag">{game.genre}</span>
            {game.platforms.map((p) => <span className="tag" key={p}>{p}</span>)}
            <span className="tag">Сложность: {game.difficulty}</span>
          </div>
          <p className="muted">
            Год выхода: {game.year}
            {game.developer && ` · Разработчик: ${game.developer}`}
            {game.publisher && ` · Издатель: ${game.publisher}`}
          </p>
          <p>{game.avg_rating ? `Средняя оценка игроков: ★ ${game.avg_rating} (${game.votes})` : 'Оценок пока нет'}</p>
          {game.description && <p>{game.description}</p>}
          {game.requirements && <details><summary>Системные требования</summary><p>{game.requirements}</p></details>}

          {!user ? (
            <div className="card pad"><Link to="/login" state={{ from: `/games/${id}` }}>Войдите</Link>, чтобы добавить игру в библиотеку.</div>
          ) : (
            <>
              <form className="card pad form" onSubmit={(e) => {
                e.preventDefault();
                run('lib', () => api.put(`/library/${id}`, lib), 'Сохранено в библиотеке');
              }}>
                <h3>Моя библиотека</h3>
                <div className="form-grid">
                  <Field label="Статус">
                    <select value={lib.status} onChange={setL('status')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                  </Field>
                  <Field label="Оценка (1–10)">
                    <select value={lib.rating} onChange={setL('rating')}>
                      <option value="">—</option>{[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}
                    </select>
                  </Field>
                  <Field label="Платформа">
                    <select value={lib.platform} onChange={setL('platform')}>
                      <option value="">—</option>{game.platforms.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </Field>
                  <Field label="Часов сыграно"><input type="number" min="0" step="0.5" value={lib.hours} onChange={setL('hours')} /></Field>
                  <Field label="Дата начала"><input type="date" value={lib.startedAt} onChange={setL('startedAt')} /></Field>
                  <Field label="Дата окончания"><input type="date" value={lib.finishedAt} onChange={setL('finishedAt')} /></Field>
                </div>
                <Msg {...msg.lib} />
                <div className="actions">
                  <button className="btn">{mine.library ? 'Сохранить' : 'Добавить в библиотеку'}</button>
                  {mine.library && (
                    <button type="button" className="btn btn-ghost" onClick={() => run('lib', () => api.del(`/library/${id}`), 'Удалено из библиотеки')}>Убрать</button>
                  )}
                </div>
              </form>

              <div className="card pad form">
                <h3>В список</h3>
                <div className="actions">
                  <select value={listId} onChange={(e) => setListId(e.target.value)} aria-label="Список">
                    <option value="">Выберите список…</option>
                    {lists.data?.items.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                  </select>
                  <button className="btn" disabled={!listId}
                    onClick={() => run('list', () => api.post(`/lists/${listId}/games`, { gameId: game.id }), 'Игра добавлена в список')}>Добавить</button>
                  <Link to="/lists" className="btn btn-ghost">Мои списки</Link>
                </div>
                <Msg {...msg.list} />
              </div>

              <form className="card pad form" onSubmit={(e) => {
                e.preventDefault();
                run('rev', () => api.put(`/reviews/${id}`, { body: review.body, isPublic: review.isPublic }), 'Заметка сохранена');
              }}>
                <h3>Моя заметка / рецензия</h3>
                <textarea rows="4" value={review.body} maxLength={5000} placeholder="Впечатления об игре…"
                  onChange={(e) => setReview({ ...review, body: e.target.value })} />
                <label className="check"><input type="checkbox" checked={review.isPublic}
                  onChange={(e) => setReview({ ...review, isPublic: e.target.checked })} /> Показывать всем (публичная рецензия)</label>
                <Msg {...msg.rev} />
                <div className="actions">
                  <button className="btn">Сохранить</button>
                  {mine.review && <button type="button" className="btn btn-ghost" onClick={() => run('rev', () => api.del(`/reviews/${id}`), 'Заметка удалена')}>Удалить</button>}
                </div>
              </form>
            </>
          )}
        </div>
      </div>

      <h2>Рецензии игроков</h2>
      {reviews.length === 0 ? <p className="muted">Публичных рецензий пока нет.</p> : (
        <div className="grid grid-2">
          {reviews.map((r) => (
            <div className="card pad" key={r.id}>
              <div className="row-between"><b>{r.nick}</b>{r.rating && <span className="tag">★ {r.rating}/10</span>}</div>
              <p>{r.body}</p>
              <div className="row-between muted small">
                <span>{fmtDate(r.created_at)}</span>
                {user && user.nick !== r.nick && (
                  <button className="link-btn" onClick={async () => {
                    const reason = window.prompt('Причина жалобы:');
                    if (!reason) return;
                    run('rep', () => api.post('/reviews/report', { type: 'review', id: r.id, reason }), 'Жалоба отправлена администратору');
                  }}>Пожаловаться</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <Msg {...msg.rep} />
    </div>
  );
}
