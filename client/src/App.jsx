import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './components/Navbar.jsx';
import Landing from './pages/Landing.jsx';
import Dashboard from './pages/Dashboard.jsx';
import LocationDetail from './pages/LocationDetail.jsx';
import Auth from './pages/Auth.jsx';
import Profile from './pages/Profile.jsx';
import { useT } from './i18n/LanguageContext.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function NotFound() {
  const { t } = useT();
  return (
    <div className="container narrow section card">
      <h1>{t('common.notFound')}</h1>
      <p className="muted">{t('common.notFoundText')}</p>
      <Link to="/" className="btn btn-primary">{t('common.goHome')}</Link>
    </div>
  );
}

export default function App() {
  const { t } = useT();
  return (
    <div className="app">
      <a href="#main" className="skip-link">{t('nav.home')}</a>
      <Navbar />
      <ScrollToTop />
      <main id="main">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/locations/:id" element={<LocationDetail />} />
          <Route path="/signin" element={<Auth mode="signin" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="container small muted">{t('footer.disclaimer')}</div>
      </footer>
    </div>
  );
}
