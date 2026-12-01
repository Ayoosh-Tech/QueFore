import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { QueueStatus, AgeText } from '../components/StatusBadges.jsx';

export default function Profile() {
  const { t } = useT();
  const { token, user, ready } = useAuth();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!ready || !token) return;
    setStatus('loading');
    api('/reports/mine', { token })
      .then((res) => { setData(res); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, [token, ready]);

  if (!ready) return <div className="container section"><p className="muted">{t('common.loading')}</p></div>;

  if (!token || !user) {
    return (
      <div className="container narrow section card">
        <p>{t('profile.signInPrompt')}</p>
        <Link to="/signin" className="btn btn-primary">{t('nav.signIn')}</Link>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1>{t('profile.title')}</h1>
      <p className="muted">{user.displayName}</p>

      {status === 'loading' && <p className="muted" role="status">{t('common.loading')}</p>}
      {status === 'error' && <p className="notice notice-error" role="alert">{t('common.error')}</p>}

      {status === 'ready' && data && (
        <>
          <div className="stats">
            <div className="card stat">
              <strong>{data.stats.total}</strong>
              <span>{t('profile.total')}</span>
            </div>
            <div className="card stat">
              <strong>{data.stats.confirmed}</strong>
              <span>{t('profile.confirmed')}</span>
              <small className="muted">{t('profile.confirmedHint')}</small>
            </div>
          </div>

          <h2>{t('profile.history')}</h2>
          {data.reports.length === 0 ? (
            <p className="muted">{t('profile.empty')}</p>
          ) : (
            <ul className="recent-list">
              {data.reports.map((r) => (
                <li key={r.id} className="card recent-item">
                  <QueueStatus status={r.queueLevel} />
                  <span>
                    {r.location ? <Link to={`/locations/${r.location.id}`}>{r.location.name}</Link> : '—'}
                  </span>
                  <span className="small muted">
                    <AgeText minutes={(Date.now() - new Date(r.createdAt).getTime()) / 60000} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
