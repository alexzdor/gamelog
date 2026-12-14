import { Loading, Msg, useFetch } from '../ui.jsx';

const COLORS = ['#1d9e75', '#4aa3df', '#e0a030', '#c0568c', '#8a7fe0', '#e2685a', '#5fc0b0', '#9aa3a8'];

export function StatCards({ s }) {
  return (
    <div className="grid grid-4">
      <div className="card pad"><div className="muted small">Пройдено игр</div><div className="big">{s.completed}</div></div>
      <div className="card pad"><div className="muted small">Средняя оценка</div><div className="big">{s.avgRating ?? '—'}</div></div>
      <div className="card pad"><div className="muted small">Всего часов</div><div className="big">{s.hours}</div></div>
      <div className="card pad"><div className="muted small">Любимый жанр</div><div className="big">{s.topGenre ?? '—'}</div></div>
    </div>
  );
}

function Pie({ data }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  if (!total) return <p className="muted">Нет данных</p>;
  let acc = 0;
  const arc = (v) => {
    const a0 = (acc / total) * 2 * Math.PI - Math.PI / 2;
    acc += v;
    const a1 = (acc / total) * 2 * Math.PI - Math.PI / 2;
    const p = (a) => [60 + 56 * Math.cos(a), 60 + 56 * Math.sin(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M60 60 L${x0} ${y0} A56 56 0 ${v / total > 0.5 ? 1 : 0} 1 ${x1} ${y1} Z`;
  };
  return (
    <div className="pie">
      <svg viewBox="0 0 120 120" width="150" height="150" role="img" aria-label="Диаграмма по жанрам">
        {data.length === 1
          ? <circle cx="60" cy="60" r="56" fill={COLORS[0]} />
          : data.map((d, i) => <path key={d.name} d={arc(d.value)} fill={COLORS[i % COLORS.length]} />)}
      </svg>
      <ul className="legend">
        {data.map((d, i) => (
          <li key={d.name}><i style={{ background: COLORS[i % COLORS.length] }} />{d.name} — {Math.round((d.value / total) * 100)}%</li>
        ))}
      </ul>
    </div>
  );
}

function Bars({ data }) {
  if (!data.length) return <p className="muted">Нет завершённых игр с датой окончания</p>;
  const max = Math.max(...data.map((d) => d.value));
  return (
    <svg viewBox={`0 0 ${data.length * 56 + 10} 150`} width={Math.round((data.length * 56 + 10) * 1.3)} height="195" className="bars" role="img" aria-label="Пройдено по годам">
      {data.map((d, i) => {
        const h = Math.max(6, (d.value / max) * 100);
        return (
          <g key={d.year} transform={`translate(${i * 56 + 10},0)`}>
            <rect y={120 - h} width="38" height={h} rx="4" fill={COLORS[0]} />
            <text x="19" y={114 - h} textAnchor="middle" className="svg-t">{d.value}</text>
            <text x="19" y="140" textAnchor="middle" className="svg-t svg-m">{d.year}</text>
          </g>
        );
      })}
    </svg>
  );
}

export const Charts = ({ s }) => (
  <div className="grid grid-2">
    <div className="card pad"><h3>Жанры</h3><Pie data={s.genres} /></div>
    <div className="card pad"><h3>Пройдено по годам</h3><Bars data={s.years} /></div>
  </div>
);

export default function Stats() {
  const { data, error, loading } = useFetch('/stats/me');
  if (loading && !data) return <Loading />;
  return (
    <div>
      <h1>Моя статистика</h1>
      <Msg error={error} />
      {data && (data.total === 0
        ? <p className="muted">Добавьте игры в библиотеку — и здесь появится статистика.</p>
        : <><StatCards s={data} /><div className="spacer" /><Charts s={data} /></>)}
    </div>
  );
}
