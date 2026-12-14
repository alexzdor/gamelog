import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { GameCard, Loading, Msg, useFetch } from '../ui.jsx';

export default function Home() {
  const { user } = useAuth();
  const { data, error, loading } = useFetch('/games?sort=added&limit=4');
  return (
    <div>
      <section className="hero">
        <div>
          <h1>Веди свою игровую библиотеку</h1>
          <p className="muted">Добавляй игры, отмечай статус прохождения, оценивай и делись списками с друзьями.</p>
          <Link className="btn btn-lg" to={user ? '/library' : '/register'}>
            {user ? 'Открыть библиотеку' : 'Начать вести библиотеку'}
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span>▶ Играю</span><span>✔ Пройдено</span><span>★ 10/10</span>
        </div>
      </section>

      <div className="row-between">
        <h2>Недавно добавленные игры</h2>
        <Link to="/catalog">Смотреть каталог →</Link>
      </div>
      <Msg error={error} />
      {loading ? <Loading /> : <div className="grid grid-4">{data?.items.map((g) => <GameCard key={g.id} game={g} />)}</div>}

      <h2>Быстрые разделы</h2>
      <div className="grid grid-4">
        <Link to="/catalog" className="card quick"><b>Каталог игр</b><span className="muted">Поиск и фильтры</span></Link>
        <Link to="/library" className="card quick"><b>Моя библиотека</b><span className="muted">Статусы и прогресс</span></Link>
        <Link to="/lists" className="card quick"><b>Списки и подборки</b><span className="muted">Публичные и личные</span></Link>
        <Link to="/community" className="card quick"><b>Друзья</b><span className="muted">Лента активности</span></Link>
      </div>
    </div>
  );
}
