import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';

export const STATUSES = ['Играю', 'Пройдено', 'Брошено', 'В планах', 'Пройдено на 100%'];

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('ru-RU') : '—');

// Загрузка данных с API: { data, error, loading, reload }
export function useFetch(path, enabled = true) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const load = useCallback(() => {
    if (!enabled || !path) return;
    setState((s) => ({ ...s, loading: true }));
    api.get(path)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => setState({ data: null, error, loading: false }));
  }, [path, enabled]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

export const Msg = ({ error, ok }) =>
  error ? <div className="alert alert-error" role="alert">{error.message || error}</div>
  : ok ? <div className="alert alert-ok" role="status">{ok}</div> : null;

export const Loading = () => <p className="muted">Загрузка…</p>;

// Обложка: картинка или цветная заглушка, цвет зависит от названия
export function Cover({ game, className = '' }) {
  if (game.cover_url) return <img className={`cover ${className}`} src={game.cover_url} alt={game.title} loading="lazy" />;
  let h = 0;
  for (const ch of game.title) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const initials = game.title.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return (
    <div className={`cover cover-ph ${className}`} role="img" aria-label={game.title}
      style={{ background: `linear-gradient(135deg, hsl(${h} 45% 34%), hsl(${(h + 50) % 360} 50% 20%))` }}>
      {initials}
    </div>
  );
}

export function GameCard({ game }) {
  return (
    <Link to={`/games/${game.id}`} className="card game-card">
      <Cover game={game} />
      <div className="game-card-title">{game.title}</div>
      <div className="tags">
        <span className="tag">{game.genre}</span>
        {game.platforms?.slice(0, 2).map((p) => <span className="tag" key={p}>{p}</span>)}
      </div>
      <div className="muted small">
        {game.year}{game.avg_rating ? ` · ★ ${game.avg_rating}` : ''}
      </div>
    </Link>
  );
}

export function Pager({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn btn-ghost" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Назад">‹</button>
      <span>{page} / {pages}</span>
      <button className="btn btn-ghost" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Вперёд">›</button>
    </div>
  );
}

export const Tabs = ({ items, value, onChange }) => (
  <div className="tabs" role="tablist">
    {items.map(([key, label]) => (
      <button key={key} role="tab" aria-selected={value === key}
        className={'tab' + (value === key ? ' active' : '')} onClick={() => onChange(key)}>{label}</button>
    ))}
  </div>
);

export const Field = ({ label, children }) => (
  <label className="field"><span>{label}</span>{children}</label>
);
