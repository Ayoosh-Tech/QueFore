
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { QueueStatus, AgeText } from '../components/StatusBadges.jsx';

const LEVELS = ['no_queue', 'short', 'moderate', 'long'];

export default function Profile() {
  const { t } = useT();
  const { token, user, ready } = useAuth();

  const [data, setData] = useState(null);
  const [locations, setLocations] = useState([]);
  const [status, setStatus] = useState('loading');
  const [editing, setEditing] = useState(null);
  const [level, setLevel] = useState('');
  const [wait, setWait] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [restoring, setRestoring] = useState(null);
  const [permanentlyDeleting, setPermanentlyDeleting] = useState(null);

  const load = useCallback(async () => {
    if (!token) return;

    setStatus('loading');

    try {
      const [reportsResult, locationsResult] = await Promise.all([
        api('/reports/mine', { token }),
        api('/locations/mine', { token })
      ]);

      setData(reportsResult);
      setLocations(locationsResult.locations || []);
      setStatus('ready');
    } catch (err) {
      setStatus('error');
    }
  }, [token]);

  useEffect(() => {
    if (ready && token) load();
  }, [ready, token, load]);

  function startEdit(report) {
    setEditing(report.id);
    setLevel(report.queueLevel);
    setWait(
      report.estimatedWaitMinutes == null
        ? ''
        : String(report.estimatedWaitMinutes)
    );
    setMessage('');
    setError('');
  }

  async function saveEdit(id) {
    setMessage('');
    setError('');

    const minutes = wait === '' ? null : Number(wait);

    if (
      minutes !== null &&
      (!Number.isInteger(minutes) || minutes < 0 || minutes > 480)
    ) {
      setError(t('profile.invalidWait'));
      return;
    }

    setSaving(true);

    try {
      await api(`/reports/${id}`, {
        method: 'PUT',
        token,
        body: {
          queueLevel: level,
          estimatedWaitMinutes: minutes
        }
      });

      setEditing(null);
      setMessage(t('profile.updated'));
      await load();
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setSaving(false);
    }
  }

  async function deleteReport(report) {
    const confirmed = window.confirm(t('profile.deleteConfirm'));

    if (!confirmed) return;

    setDeleting(report.id);
    setMessage('');
    setError('');

    try {
      await api(`/reports/${report.id}`, {
        method: 'DELETE',
        token
      });

      if (editing === report.id) setEditing(null);

      setMessage(t('profile.deleted'));
      await load();
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setDeleting(null);
    }
  }

  async function restoreLocation(location) {
    const confirmed = window.confirm(
      //`Restore "${location.name}"? It will become visible again.`
        t('profile.restoreConfirm', { name: location.name })
    );

    if (!confirmed) return;

    setRestoring(location.id);
    setMessage('');
    setError('');

    try {
      await api(`/locations/${location.id}/restore`, {
        method: 'POST',
        token
      });

      //setMessage(`${location.name} has been restored.`);
      setMessage(t('profile.restored', { name: location.name }));
      await load();
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setRestoring(null);
    }
  }


async function permanentlyDeleteLocation(location) {
  const confirmed = window.confirm(
    t('profile.permanentDeleteConfirm', { name: location.name })
  );

  if (!confirmed) return;

  setPermanentlyDeleting(location.id);
  setMessage('');
  setError('');

  try {
    await api(`/locations/${location.id}/permanent`, {
      method: 'DELETE',
      token
    });

    setMessage(
      t('profile.permanentlyDeleted', { name: location.name })
    );

    await load();
  } catch (err) {
    setError(err.message || t('common.error'));
  } finally {
    setPermanentlyDeleting(null);
  }
}


  if (!ready) {
    return (
      <div className="container section">
        <p className="muted">{t('common.loading')}</p>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <div className="container narrow section card">
        <p>{t('profile.signInPrompt')}</p>
        <Link to="/signin" className="btn btn-primary">
          {t('nav.signIn')}
        </Link>
      </div>
    );
  }

  
  return (
    <div className="container section">
      <h1>{t('profile.title')}</h1>
      <p className="muted">{user.displayName}</p>

      {status === 'loading' && (
        <p className="muted" role="status">
          {t('common.loading')}
        </p>
      )}

      {status === 'error' && (
        <p className="notice notice-error" role="alert">
          {t('common.error')}
        </p>
      )}

      {message && (
        <p className="notice notice-success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="notice notice-error" role="alert">
          {error}
        </p>
      )}

      {status === 'ready' && (
        <>
          <section>
            <h2>{t('profile.myLocations')}</h2>

            {locations.length === 0 ? (
              <p className="muted">
                {t('profile.noLocations')}
              </p>
            ) : (
              <ul className="recent-list">
                {locations.map((location) => (
                  <li key={location.id} className="card recent-item">
                    <div>
                      <strong>{location.name}</strong>
                      <p className="small muted">
                        {location.category} · {location.area || location.city}
                      </p>
                    </div>

                    {/* {location.isDeleted ? (
                      <div>
                        <span className="small muted">
                         {t('profile.deletedLocations')}
                        </span>

                        <button
                          className="btn btn-primary"
                          type="button"
                          disabled={restoring !== null}
                          onClick={() => restoreLocation(location)}
                        >
                          {restoring === location.id
                            ? t('profile.restoring')
                            : t('profile.restore')}
                        </button>
                      </div>
                    ) : (
                      <Link
                        to={`/locations/${location.id}`}
                        className="btn btn-ghost"
                      >
                        {t('profile.view')}
                      </Link>
                    )} */}


{location.isDeleted ? (
  <div className="report-actions">
{/*<span className="small muted">
      {t('profile.deletedLocations')}
    </span>*/}

  { /*  <button
      className="btn btn-primary"
      type="button"
      disabled={
        restoring !== null || permanentlyDeleting !== null
      }
      onClick={() => restoreLocation(location)}
    >
      {restoring === location.id
        ? t('profile.restoring')
        : t('profile.restore')}
    </button>

    <button
      className="btn btn-danger"
      type="button"
      disabled={
        restoring !== null || permanentlyDeleting !== null
      }
      onClick={() => permanentlyDeleteLocation(location)}
    >
      {permanentlyDeleting === location.id
        ? t('common.loading')
        : t('profile.permanentDelete')}
    </button> */}

    <div className="location-actions">
  <button
    className="btn btn-primary"
    type="button"
    disabled={restoring !== null}
    onClick={() => restoreLocation(location)}
  >
    {restoring === location.id
      ? t('profile.restoring')
      : t('profile.restore')}
  </button>

  <button
    className="btn btn-danger"
    type="button"
    disabled={permanentlyDeleting !== null}
    onClick={() => permanentlyDeleteLocation(location)}
  >
    {permanentlyDeleting === location.id
      ? t('common.loading')
      : t('profile.permanentDelete')}
  </button>
</div>
  </div> 
) : (
  <Link
    to={`/locations/${location.id}`}
    className="btn btn-ghost"
  >
    {t('profile.view')}
  </Link>
)}

                  </li>
                ))}
              </ul>
            )}
          </section>

          <hr />

          {data && (
            <>
              <div className="stats">
                <div className="card stat">
                  <strong>{data.stats.total}</strong>
                  <span>{t('profile.total')}</span>
                </div>

                <div className="card stat">
                  <strong>{data.stats.confirmed}</strong>
                  <span>{t('profile.confirmed')}</span>
                  <small className="muted">
                    {t('profile.confirmedHint')}
                  </small>
                </div>
              </div>

              <h2>{t('profile.history')}</h2>

              {data.reports.length === 0 ? (
                <p className="muted">{t('profile.empty')}</p>
              ) : (
                <ul className="recent-list">
                  {data.reports.map((report) => (
                    <li key={report.id} className="card recent-item">
                      <QueueStatus status={report.queueLevel} />

                      <span>
                        {report.location ? (
                          <Link to={`/locations/${report.location.id}`}>
                            {report.location.name}
                          </Link>
                        ) : '—'}
                      </span>

                      <span className="small muted">
                        <AgeText
                          minutes={
                            (Date.now() -
                              new Date(report.createdAt).getTime()) /
                            60000
                          }
                        />
                        {report.updatedAt
                          ? ` · ${t('profile.updated')}`
                          : ''}
                      </span>

                      {editing === report.id ? (
                        <div className="edit-report">
                          <label className="field">
                            <span>{t('report.level')}</span>
                            <select
                              value={level}
                              onChange={(e) => setLevel(e.target.value)}
                            >
                              {LEVELS.map((item) => (
                                <option key={item} value={item}>
                                  {t(`queue.${item}`)}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="field">
                            <span>{t('profile.wait')}</span>
                            <input
                              type="number"
                              min="0"
                              max="480"
                              value={wait}
                              onChange={(e) => setWait(e.target.value)}
                            />
                          </label>

                          <button
                            className="btn btn-primary"
                            type="button"
                            disabled={saving}
                            onClick={() => saveEdit(report.id)}
                          >
                            {saving
                              ? t('common.loading')
                              : t('profile.save')}
                          </button>

                          <button
                            className="btn btn-ghost"
                            type="button"
                            disabled={saving}
                            onClick={() => setEditing(null)}
                          >
                            {t('common.cancel')}
                          </button>
                        </div>
                      ) : (
                        <div className="report-actions">
                          <button
                            className="btn btn-ghost"
                            type="button"
                            disabled={deleting !== null}
                            onClick={() => startEdit(report)}
                          >
                            {t('profile.edit')}
                          </button>

                          <button
                            className="btn btn-ghost"
                            type="button"
                            disabled={deleting !== null}
                            onClick={() => deleteReport(report)}
                          >
                            {deleting === report.id
                              ? t('common.loading')
                              : t('profile.delete')}
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
