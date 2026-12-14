import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GameCard, Loading, Msg, Pager, useFetch } from '../ui.jsx';

export default function Catalog() {
  const [sp, setSp] = useSearchParams();
  const get = (k) => sp.get(k) || '';
  const [text, setText] = useState(get('q'));
  useEffect(() => setText(sp.get('q') || ''), [sp]);

  const meta = useFetch('/games/meta').data;
  const { data, error, loading } = useFetch('/games?' + sp.toString());

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    v ? n.set(k, v) : n.delete(k);
    if (k !== 'page') n.delete('page');
    setSp(n);
  };
  const reset = () => setSp({});

  const Select = ({ k, label, options }) => (
    <label className="field">
      <span>{label}</span>
      <select value={get(k)} onChange={(e) => set(k, e.target.value)}>
        <option value="">Любой</option>
        {options?.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );

  return (
    <div>
      <div className="row-between">
        <h1>Каталог игр</h1>
        <label className="field inline">
          <span>Сортировка</span>
          <select value={get('sort') || 'added'} onChange={(e) => set('sort', e.target.value)}>
            <option value="added">По дате добавления</option>
            <option value="rating">По оценке</option>
            <option value="title">По названию</option>
          </select>
        </label>
      </div>
      <div className="layout-side">
        <aside className="card filters">
          <form onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); }}>
            <label className="field"><span>Название</span>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Поиск по названию" />
            </label>
            <button className="btn btn-block">Найти</button>
          </form>
          <Select k="genre" label="Жанр" options={meta?.genres} />
          <Select k="platform" label="Платформа" options={meta?.platforms} />
          <Select k="year" label="Год выхода" options={meta?.years} />
          <Select k="difficulty" label="Сложность" options={meta?.difficulties} />
          <button className="btn btn-ghost btn-block" onClick={reset}>Сбросить фильтры</button>
        </aside>
        <section>
          <Msg error={error} />
          {loading && !data ? <Loading /> : data && (
            <>
              <p className="muted small">Найдено игр: {data.total}</p>
              {data.items.length === 0 ? <p>Ничего не найдено. Попробуйте изменить фильтры.</p> : (
                <div className="grid grid-3">{data.items.map((g) => <GameCard key={g.id} game={g} />)}</div>
              )}
              <Pager page={data.page} pages={data.pages} onChange={(p) => set('page', String(p))} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
