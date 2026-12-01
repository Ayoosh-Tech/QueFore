import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X, Globe } from 'lucide-react';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function Logo({ size = 32 }) {
  return <img src="/logo.svg" width={size} height={size} alt="" aria-hidden="true" />;
}

export default function Navbar() {
  const { t, lang, setLang } = useT();
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile menu whenever the page changes.
  useEffect(() => setOpen(false), [location.pathname]);

  const links = [
    { to: '/dashboard', label: t('nav.dashboard') },
    ...(user ? [{ to: '/profile', label: t('nav.profile') }] : [])
  ];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="QueFore home">
          <Logo />
          <span className="brand-name">QueFore</span>
        </Link>

        <nav className={`nav-links ${open ? 'is-open' : ''}`} aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="nav-link">{l.label}</NavLink>
          ))}

          <div className="lang-switch" role="group" aria-label={t('nav.language')}>
            <Globe size={16} aria-hidden="true" />
            <button type="button" className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} aria-pressed={lang === 'en'}>EN</button>
            <button type="button" className={lang === 'ha' ? 'active' : ''} onClick={() => setLang('ha')} aria-pressed={lang === 'ha'}>HA</button>
          </div>

          {user ? (
            <button type="button" className="btn btn-ghost" onClick={signOut}>{t('nav.signOut')}</button>
          ) : (
            <>
              <NavLink to="/signin" className="btn btn-ghost">{t('nav.signIn')}</NavLink>
              <NavLink to="/register" className="btn btn-primary">{t('nav.register')}</NavLink>
            </>
          )}
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-label={open ? t('nav.closeMenu') : t('nav.menu')}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
    </header>
  );
}
