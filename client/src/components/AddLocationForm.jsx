import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useT } from '../i18n/LanguageContext.jsx';
import { api } from '../lib/api.js';

const CATEGORIES = ['bank', 'fuel', 'pharmacy', 'hospital'];

export default function AddLocationForm({ onCreated }) {
  const { token } = useAuth();
  const { t } = useT();
  const [form, setForm] = useState({ name: '', category: 'bank', area: '', address: '', lat: '', lng: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  function change(e) { setForm(v => ({ ...v, [e.target.name]: e.target.value })); }
  function useGps() {
    if (!navigator.geolocation) { setError(true); setMessage(t('locationForm.gpsError')); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(pos => {
      setForm(v => ({ ...v, lat: String(pos.coords.latitude), lng: String(pos.coords.longitude) }));
      setBusy(false); setMessage('');
    }, () => { setBusy(false); setError(true); setMessage(t('locationForm.gpsError')); }, { enableHighAccuracy: true, timeout: 12000 });
  }
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage(''); setError(false);
    try {
      await api('/locations', { method: 'POST', token, body: { ...form, lat: Number(form.lat), lng: Number(form.lng) } });
      setMessage(t('locationForm.success'));
      setForm({ name: '', category: 'bank', area: '', address: '', lat: '', lng: '' });
      onCreated?.();
    } catch (err) { setError(true); setMessage(err.message || t('common.error')); }
    finally { setBusy(false); }
  }
  if (!token) return <p className="small muted">{t('locationForm.login')}</p>;
  return <section className="card section">
    <h2>{t('locationForm.title')}</h2>
    <form onSubmit={submit} className="stack">
      <label className="field"><span>{t('locationForm.name')}</span><input name="name" value={form.name} onChange={change} minLength="2" maxLength="120" required /></label>
      <label className="field"><span>{t('locationForm.category')}</span><select name="category" value={form.category} onChange={change}>{CATEGORIES.map(c => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}</select></label>
      <label className="field"><span>{t('locationForm.area')}</span><input name="area" value={form.area} onChange={change} maxLength="120" required /></label>
      <label className="field"><span>{t('locationForm.address')}</span><input name="address" value={form.address} onChange={change} maxLength="240" /></label>
      <button className="btn btn-ghost" type="button" onClick={useGps} disabled={busy}>{t('locationForm.useGps')}</button>
      <div className="form-grid">
        <label className="field"><span>{t('locationForm.latitude')}</span><input name="lat" type="number" step="any" value={form.lat} onChange={change} required /></label>
        <label className="field"><span>{t('locationForm.longitude')}</span><input name="lng" type="number" step="any" value={form.lng} onChange={change} required /></label>
      </div>
      {message && <p className={`notice ${error ? 'notice-error' : 'notice-success'}`} role="status">{message}</p>}
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? t('common.loading') : t('locationForm.submit')}</button>
    </form>
  </section>;
}
