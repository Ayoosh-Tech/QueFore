import { useState } from 'react';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, ApiError } from '../lib/api.js';
import { pendingAdd } from '../lib/idb.js';


const LEVELS = ['no_queue', 'short', 'moderate', 'long'];

// status: idle | submitting | sent | pending | error
export default function ReportForm({ locationId, onSubmitted }) {
  const { t } = useT();
  const { token, user } = useAuth();
  const [level, setLevel] = useState('');
  const [wait, setWait] = useState('');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  function validate() {
    if (!LEVELS.includes(level)) return t('report.levelRequired');
    if (wait !== '' && !(/^\d+$/.test(wait) && Number(wait) >= 0 && Number(wait) <= 480)) return t('report.waitInvalid');
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) { setStatus('error'); setMessage(problem); return; }

    const payload = {
      locationId,
      queueLevel: level,
      estimatedWaitMinutes: wait === '' ? null : Number(wait)
    };

    // Offline: keep the report on this device. It is NOT submitted until the server confirms it.
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      await pendingAdd({ id: crypto.randomUUID(), createdAt: Date.now(), ...payload });
      setStatus('pending');
      setMessage(t('report.savedPending'));
      reset();
      return;
    }

    setStatus('submitting');
    setMessage('');
    try {
      await api('/reports', { method: 'POST', body: payload, token });
      setStatus('sent');
      setMessage(t('report.success'));
      reset();
      onSubmitted?.();
    } catch (err) {
      if (err instanceof ApiError && err.status === 0) {
        await pendingAdd({ id: crypto.randomUUID(), createdAt: Date.now(), ...payload });
        setStatus('pending');
        setMessage(t('report.network'));
        reset();
      } else if (err instanceof ApiError && err.status === 409) {
        setStatus('error');
        setMessage(t('report.duplicate'));
      } else if (err instanceof ApiError && err.status === 429) {
        setStatus('error');
        setMessage(t('report.rateLimited'));
      } else {
        setStatus('error');
        setMessage(err.message && err.status === 400 ? err.message : t('report.error'));
      }
    }
  }

  function reset() { setLevel(''); setWait(''); }

  return (
    <section className="card report-card" aria-labelledby="report-title">
      <h2 id="report-title">{t('report.title')}</h2>
      <p className="muted">{t('report.intro')}</p>
      <p className="small muted">
        {user ? t('report.signedInAs', { name: user.displayName }) : t('report.anonymousNote')}
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="level-group">
          <legend>{t('report.level')}</legend>
          {LEVELS.map((l) => (
            <label key={l} className={`level-option level-${l} ${level === l ? 'selected' : ''}`}>
              <input type="radio" name="level" value={l} checked={level === l} onChange={() => setLevel(l)} />
              <span>{t(`queue.${l}`)}</span>
            </label>
          ))}
        </fieldset>

        <label className="field">
          <span>{t('report.wait')}</span>
          <input
            type="text"
            inputMode="numeric"
            value={wait}
            onChange={(e) => setWait(e.target.value.slice(0, 3))}
            placeholder="0 – 480"
            aria-describedby="wait-hint"
          />
          <small id="wait-hint" className="muted">{t('report.waitHint')}</small>
        </label>

        {message && (
          <p role={status === 'error' ? 'alert' : 'status'} className={`notice notice-${status}`}>{message}</p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={status === 'submitting'}>
          {status === 'submitting' ? t('report.submitting') : t('report.submit')}
        </button>
      </form>
    </section>
  );
}
