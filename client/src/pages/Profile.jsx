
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
  const [status, setStatus] = useState('loading');
  const [editing, setEditing] = useState(null);
  const [level, setLevel] = useState('');
  const [wait, setWait] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(() => {
    if (!token) return;

    setStatus('loading');

    api('/reports/mine', { token })
      .then((res) => {
        setData(res);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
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

    if (minutes !== null && (!Number.isInteger(minutes) || minutes < 0 || minutes > 480)) {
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
      load();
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
      load();
    } catch (err) {
      setError(err.message || t('common.error'));
    } finally {
      setDeleting(null);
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
        <p className="muted" role="status">{t('common.loading')}</p>
      )}

      {status === 'error' && (
        <p className="notice notice-error" role="alert">
          {t('common.error')}
        </p>
      )}

      {message && (
        <p className="notice notice-success" role="status">{message}</p>
      )}

      {error && (
        <p className="notice notice-error" role="alert">{error}</p>
      )}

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
                        (Date.now() - new Date(report.createdAt).getTime()) / 60000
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
                        {saving ? t('common.loading') : t('profile.save')}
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
    </div>
  );
}
