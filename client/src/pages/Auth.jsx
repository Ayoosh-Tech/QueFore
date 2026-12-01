import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, ApiError } from '../lib/api.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Auth({ mode = 'signin' }) {
  const { t } = useT();
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ email: '', password: '', displayName: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!EMAIL_RE.test(form.email.trim())) return setError(t('auth.invalidEmail'));
    if (form.password.length < 8) return setError(t('auth.passwordShort'));
    if (isRegister && form.displayName.trim().length < 2) return setError(t('auth.nameShort'));

    setBusy(true);
    try {
      const path = isRegister ? '/auth/register' : '/auth/login';
      const body = isRegister
        ? { email: form.email, password: form.password, displayName: form.displayName }
        : { email: form.email, password: form.password };
      const res = await api(path, { method: 'POST', body });
      signIn(res.token, res.user);
      navigate('/profile');
    } catch (err) {
      // Show the server's specific message (e.g. "already exists") when available.
      setError(err instanceof ApiError && err.status !== 0 ? err.message : t('auth.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container narrow section">
      <section className="card auth-card">
        <h1>{isRegister ? t('auth.registerTitle') : t('auth.signInTitle')}</h1>
        {isRegister && <p className="muted">{t('auth.registerIntro')}</p>}
        <p className="small muted">{t('auth.signedOutNote')}</p>

        <form onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span>{t('auth.email')}</span>
            <input type="email" autoComplete="email" value={form.email} onChange={update('email')} required />
          </label>
          <label className="field">
            <span>{t('auth.password')}</span>
            <input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={update('password')} required />
          </label>
          {isRegister && (
            <label className="field">
              <span>{t('auth.displayName')}</span>
              <input type="text" autoComplete="nickname" value={form.displayName} onChange={update('displayName')} maxLength={40} required />
            </label>
          )}

          {error && <p role="alert" className="notice notice-error">{error}</p>}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? t('common.loading') : isRegister ? t('auth.submitRegister') : t('auth.submitSignIn')}
          </button>
        </form>

        <p className="small">
          {isRegister ? <Link to="/signin">{t('auth.haveAccount')}</Link> : <Link to="/register">{t('auth.noAccount')}</Link>}
        </p>
      </section>
    </div>
  );
}
