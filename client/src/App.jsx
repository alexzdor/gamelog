import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Loading } from './ui.jsx';
import Home from './pages/Home.jsx';
import Catalog from './pages/Catalog.jsx';
import GamePage from './pages/GamePage.jsx';
import Library from './pages/Library.jsx';
import Stats from './pages/Stats.jsx';
import { Lists, ListPage } from './pages/Lists.jsx';
import { Community, Compare, UserProfile } from './pages/Community.jsx';
import { Login, Register } from './pages/AuthPages.jsx';
import { About, Contacts } from './pages/Static.jsx';
import Admin from './pages/Admin.jsx';

function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function Header() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  const loc = useLocation();
  const [q, setQ] = useState('');
  useEffect(() => setOpen(false), [loc.pathname]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
  };
  const search = (e) => {
    e.preventDefault();
    nav(`/catalog?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <header className="header">
      <div className="container header-in">
        <Link to="/" className="brand">GameLog</Link>
        <nav className={'nav' + (open ? ' open' : '')} aria-label="Основное меню">
          <NavLink to="/catalog">Каталог игр</NavLink>
          <NavLink to="/library">Библиотека</NavLink>
          <NavLink to="/stats">Статистика</NavLink>
          <NavLink to="/lists">Списки</NavLink>
          <NavLink to="/community">Сообщество</NavLink>
          {user?.role === 'admin' && <NavLink to="/admin">Админ-панель</NavLink>}
        </nav>
        <form className="search" onSubmit={search} role="search">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск игр…" aria-label="Поиск игр" />
        </form>
        <div className="header-actions">
          <button className="icon-btn" onClick={toggleTheme} aria-label="Сменить тему" title="Сменить тему">
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          {user ? (
            <>
              <Link to={`/user/${user.nick}`} className="user-chip">{user.nick}</Link>
              <button className="btn btn-ghost" onClick={() => { logout(); nav('/'); }}>Выйти</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">Войти</Link>
              <Link to="/register" className="btn">Регистрация</Link>
            </>
          )}
          <button className="icon-btn burger" onClick={() => setOpen(!open)} aria-label="Меню" aria-expanded={open}>☰</button>
        </div>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Header />
      <main className="container main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/games/:id" element={<GamePage />} />
          <Route path="/library" element={<Protected><Library /></Protected>} />
          <Route path="/stats" element={<Protected><Stats /></Protected>} />
          <Route path="/lists" element={<Lists />} />
          <Route path="/lists/:id" element={<ListPage />} />
          <Route path="/community" element={<Protected><Community /></Protected>} />
          <Route path="/community/compare/:nick" element={<Protected><Compare /></Protected>} />
          <Route path="/user/:nick" element={<UserProfile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/about" element={<About />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
          <Route path="*" element={<div><h1>Страница не найдена</h1><Link to="/">На главную</Link></div>} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container footer-in">
          <span>© GameLog, 2026</span>
          <span><Link to="/about">О проекте</Link> · <Link to="/contacts">Обратная связь</Link></span>
        </div>
      </footer>
    </>
  );
}
