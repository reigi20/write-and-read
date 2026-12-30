/** FILE: components/Navbar.tsx - top bar. Shows different links depending on whether `user` exists. */
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';


export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  // NavLink knows if its page is the current one (isActive), so the active link is highlighted.
  const link = ({ isActive }: { isActive: boolean }) => `text-sm ${isActive ? 'font-semibold text-brand-700' : 'text-slate-600 hover:text-brand-700'}`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl items-center gap-5 px-4 py-3" aria-label="Main">
        
      <Link to="/" className="font-serif text-xl font-bold text-brand-700">Write &amp; Read</Link> 
      
      
      <NavLink to="/" end className={link}>Browse</NavLink>
      {user && <NavLink to="/library" className={link}>My library</NavLink>}
      {user && <NavLink to="/dashboard" className={link}>Write</NavLink>}
      
      <div className="ml-auto flex items-center gap-3">
        {user ? (
          <>
           <NotificationBell />
          <Link to={`/u/${user.username}`} className="text-sm text-slate-700 hover:underline">@{user.username}</Link>
          <button className="btn-secondary" onClick={() => { logout(); navigate('/'); }}>Log out</button>
          </>
          ) : (
          <>
          <Link to="/login" className="btn-secondary">Log in</Link>
          <Link to="/register" className="btn-primary">Register</Link>
          </>
        )}
      </div>
    </nav>
  </header>
);
}
