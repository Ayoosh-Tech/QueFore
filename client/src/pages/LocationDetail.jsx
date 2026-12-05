import { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Navigation, Clock, Info, Trash2 } from 'lucide-react';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, ApiError } from '../lib/api.js';
import { cacheSet, cacheGet } from '../lib/idb.js';
import { QueueStatus, ConfidenceBadge, AgeText, ConfidenceExplainer } from '../components/StatusBadges.jsx';
import ReportForm from '../components/ReportForm.jsx';

export default function LocationDetail() {
  const { t } = useT();
  const { token, user } = useAuth();
const navigate = useNavigate();

const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState('');
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | notFound | error
  const [cachedAt, setCachedAt] = useState(null);
  const [explainOpen, setExplainOpen] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await api(`/locations/${id}`);
      setData(res);
      setCachedAt(null);
      setStatus('ready');
      await cacheSet(`location:${id}`, res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return setStatus('notFound');
      const saved = await cacheGet(`location:${id}`).catch(() => null);
      if (saved) {
        setData(saved.data);
        setCachedAt(saved.cachedAt);
        setStatus('ready');
      } else {
        setStatus('error');
      }
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (status === 'loading') return <div className="container section"><p className="muted" role="status">{t('common.loading')}</p></div>;
  if (status === 'notFound') return <div className="container section"><p className="notice notice-error">{t('detail.notFound')}</p></div>;
  if (status === 'error') {
   async function handleDeleteLocation() {
  const confirmed = window.confirm(
    'Are you sure you want to remove this location? This action cannot be undone.'
  );

  if (!confirmed) return;

  setDeleting(true);
  setDeleteError('');

  try {
    await api(`/locations/${loc.id}`, {
      method: 'DELETE',
      token
    });

    navigate('/dashboard');
  } catch (err) {
    setDeleteError(err.message || 'Unable to remove this location.');
    setDeleting(false);
  }
}

    return (
      <div className="container section notice notice-error" role="alert">
        {t('dashboard.error')} <button type="button" className="btn btn-ghost" onClick={load}>{t('common.retry')}</button>
      </div>
    );
  }

  const { location: loc, recentReports, alternatives } = data;
  const s = loc.summary;
  const isStale = cachedAt != null;

  return (
    <div className="container detail">
      <Link to="/dashboard" className="back-link"><ArrowLeft size={16} aria-hidden="true" /> {t('detail.back')}</Link>

      <header className="detail-head">
        <span className="category-tag">{t(`categories.${loc.category}`)}</span>
        {loc.isDemo && <span className="demo-badge">{t('detail.demoBadge')}</span>}{loc.isCommunitySubmitted && <span className="demo-badge">{t('detail.communityBadge')}</span>}
        <h1>{loc.name}</h1>
        <p className="muted">{[loc.area, loc.address, loc.city].filter(Boolean).join(' · ')}</p>

        {loc.isCommunitySubmitted && user && (
  <div className="location-delete-action">
    <button
      type="button"
      className="btn btn-danger"
      onClick={handleDeleteLocation}
      disabled={deleting}
    >
      <Trash2 size={16} />
      {deleting ? 'Removing...' : 'Remove My Location'}
    </button>

    {deleteError && (
      <p className="notice notice-error" role="alert">
        {deleteError}
      </p>
    )}
  </div>
)}

        {isStale && (
          <p className="notice notice-cached small">
            {t('detail.staleNote')} (<AgeText minutes={(Date.now() - cachedAt) / 60000} />)
          </p>
        )}
      </header>

      <div className="detail-grid">
        <section className="card" aria-labelledby="status-title">
          <h2 id="status-title">{t('detail.currentStatus')}</h2>
          <div className="chip-row">
            <QueueStatus status={s.status} />
            {s.status !== 'unknown' && <ConfidenceBadge confidence={s.confidence} onExplain={() => setExplainOpen(true)} />}
          </div>

          {s.status === 'unknown' ? (
            <p className="muted">{t('queue.unknownText')}</p>
          ) : (
            <ul className="facts">
              <li><Clock size={16} aria-hidden="true" /> {t('queue.lastReport')}: <AgeText minutes={s.lastReportAgeMinutes} /></li>
              {s.estimatedWaitMinutes != null && (
                <li>{t('queue.estWait')}: {t('queue.minutes', { count: s.estimatedWaitMinutes })}</li>
              )}
              <li>{t('confidence.reasons.' + s.confidenceReason)}</li>
              {s.conflicting && <li className="warn"><Info size={16} aria-hidden="true" /> {t('confidence.reasons.conflicting_reports')}</li>}
            </ul>
          )}
          <p className="small muted">{t('confidence.notVerified')}</p>
          <p className="small muted">
            <Navigation size={14} aria-hidden="true" /> {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
          </p>
        </section>

        <ReportForm locationId={loc.id} onSubmitted={load} />
      </div>

      <section className="section" aria-labelledby="alt-title">
        <h2 id="alt-title">{t('detail.alternatives')}</h2>
        {alternatives.length === 0 ? (
          <p className="muted">{t('detail.altNone')}</p>
        ) : (
          <div className="location-grid">
            {alternatives.map((a) => (
              <article key={a.id} className="card">
                <h3><Link to={`/locations/${a.id}`}>{a.name}</Link></h3>
                <p className="small muted">{t('detail.distance', { km: a.distanceKm.toFixed(1) })}</p>
                <div className="chip-row">
                  <QueueStatus status={a.status} />
                  <ConfidenceBadge confidence={a.confidence} />
                </div>
                <ul className="reasons small">
                  {a.reasons.map((r) => <li key={r}>{t(`detail.altReasons.${r}`)}</li>)}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="recent-title">
        <h2 id="recent-title">{t('detail.recent')}</h2>
        {recentReports.length === 0 ? (
          <p className="muted">{t('detail.noReports')}</p>
        ) : (
          <ul className="recent-list">
            {recentReports.slice(0, 10).map((r) => (
              <li key={r.id} className="card recent-item">
                <QueueStatus status={r.queueLevel} />
                <span className="small muted">
                  <AgeText minutes={(Date.now() - new Date(r.createdAt).getTime()) / 60000} />
                  {r.estimatedWaitMinutes != null && ` · ${t('queue.minutes', { count: r.estimatedWaitMinutes })}`}
                </span>
                {r.isDemo && <span className="demo-badge">{t('detail.demoBadge')}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfidenceExplainer open={explainOpen} onClose={() => setExplainOpen(false)} />
    </div>
  );
}
