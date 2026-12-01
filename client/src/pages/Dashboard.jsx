import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, List, Map as MapIcon, LocateFixed, WifiOff, AlertTriangle } from 'lucide-react';
import { useT } from '../i18n/LanguageContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { cacheSet, cacheGet, pendingAll } from '../lib/idb.js';
import { flushPending } from '../lib/sync.js';
import LocationCard from '../components/LocationCard.jsx';
import MapView from '../components/MapView.jsx';
import AddLocationForm from '../components/AddLocationForm.jsx';
import { ConfidenceExplainer } from '../components/StatusBadges.jsx';
import { haversineKm } from '../lib/geo.js';

const CATEGORIES = ['all', 'bank', 'fuel', 'pharmacy', 'hospital'];

export default function Dashboard() {
  const { t } = useT();
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const category = CATEGORIES.includes(params.get('category')) ? params.get('category') : 'all';
  const [query, setQuery] = useState(params.get('q') || '');
  const [view, setView] = useState('list');
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');   // loading | ready | error
  const [cachedAt, setCachedAt] = useState(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [origin, setOrigin] = useState(null);
  const [geoState, setGeoState] = useState('idle');
  const [syncNote, setSyncNote] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  const q = params.get('q') || '';
  const cacheKey = `locations:${category}:${q}`;

  const load = useCallback(async () => {
    setStatus('loading');
    const qs = new URLSearchParams();
    if (category !== 'all') qs.set('category', category);
    if (q) qs.set('q', q);
    try {
      const data = await api(`/locations?${qs.toString()}`);
      setItems(data.items);
      setCachedAt(null);
      setStatus('ready');
      await cacheSet(cacheKey, data.items);
    } catch {
      // Offline or server down: fall back to the last saved copy, clearly labelled.
      const saved = await cacheGet(cacheKey).catch(() => null);
      if (saved) {
        setItems(saved.data);
        setCachedAt(saved.cachedAt);
        setStatus('ready');
      } else {
        setStatus('error');
      }
    }
  }, [category, q, cacheKey]);

  useEffect(() => { load(); }, [load, reloadKey]);

  // Send any reports saved offline when connectivity returns.
  const syncNow = useCallback(async () => {
    const before = (await pendingAll()).length;
    if (!before) return;
    setSyncNote(t('common.syncing'));
    const { sent } = await flushPending(token);
    setPendingCount((await pendingAll()).length);
    setSyncNote(sent ? t('common.synced', { count: sent }) : '');
  }, [token, t]);

  useEffect(() => {
    pendingAll().then((p) => setPendingCount(p.length)).catch(() => {});
    syncNow();
    const onOnline = () => { syncNow(); setReloadKey((k) => k + 1); };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [syncNow]);

  function submitSearch(e) {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (query.trim()) next.set('q', query.trim()); else next.delete('q');
    setParams(next);
  }

  function setCategory(cat) {
    const next = new URLSearchParams(params);
    if (cat === 'all') next.delete('category'); else next.set('category', cat);
    setParams(next);
  }

  function useMyLocation() {
    if (!navigator.geolocation) { setGeoState('unsupported'); return; }
    setGeoState('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setGeoState('ready'); },
      () => setGeoState('denied'),
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }

  const withDistance = useMemo(
    () => items.map((l) => ({ ...l, distanceKm: origin ? haversineKm(origin, l) : null }))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0)),
    [items, origin]
  );

  const isCachedView = cachedAt != null;

  return (
    <div className="container dashboard">
      <header className="dash-head">
        <h1>{t('dashboard.title')}</h1>
        <p className="notice notice-demo small">{t('dashboard.demoNotice')}</p>
        {isCachedView && <p className="notice notice-cached small"><WifiOff size={16} aria-hidden="true" /> {t('dashboard.cachedNotice')}</p>}
        {pendingCount > 0 && <p className="notice notice-pending small">{t('report.pendingCount', { count: pendingCount })}</p>}
        {syncNote && <p className="small muted" role="status">{syncNote}</p>}
      </header>

      <form className="search-bar" onSubmit={submitSearch} role="search">
        <label className="sr-only" htmlFor="q">{t('dashboard.searchPlaceholder')}</label>
        <Search size={18} aria-hidden="true" />
        <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('dashboard.searchPlaceholder')} maxLength={80} />
        <button type="submit" className="btn btn-primary">{t('dashboard.search')}</button>
      </form>


      <AddLocationForm onCreated={() => setReloadKey((k) => k + 1)} />

      <div className="toolbar">
        <div className="tabs" role="tablist">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={category === c}
              className={`tab ${category === c ? 'active' : ''}`}
              onClick={() => setCategory(c)}
              type="button"
            >
              {t(`categories.${c}`)}
            </button>
          ))}
        </div>

        <div className="toolbar-right">
          <div className="view-toggle" role="group" aria-label="View">
            <button type="button" className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-pressed={view === 'list'}>
              <List size={16} aria-hidden="true" /> {t('dashboard.listView')}
            </button>
            <button type="button" className={view === 'map' ? 'active' : ''} onClick={() => setView('map')} aria-pressed={view === 'map'}>
              <MapIcon size={16} aria-hidden="true" /> {t('dashboard.mapView')}
            </button>
          </div>
          <button type="button" className="btn btn-ghost" onClick={useMyLocation} disabled={geoState === 'locating'}>
            <LocateFixed size={16} aria-hidden="true" /> {geoState === 'locating' ? t('common.loading') : t('dashboard.nearMe')}
          </button>
        </div>
      </div>

      {(geoState === 'denied' || geoState === 'unsupported') && <p className="small muted">{t('dashboard.geoDenied')}</p>}

      {status === 'loading' && <p className="muted" role="status">{t('dashboard.loading')}</p>}

      {status === 'error' && (
        <div className="notice notice-error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" /> {t('dashboard.error')}
          <button type="button" className="btn btn-ghost" onClick={() => setReloadKey((k) => k + 1)}>{t('common.retry')}</button>
        </div>
      )}

      {status === 'ready' && withDistance.length === 0 && (
        <div className="card empty-state">
          <h2>{t('dashboard.empty')}</h2>
          <p className="muted">{t('dashboard.emptyHint')}</p>
        </div>
      )}

      {status === 'ready' && withDistance.length > 0 && view === 'list' && (
        <div className="location-grid">
          {withDistance.map((loc) => (
            <LocationCard
              key={loc.id}
              location={loc}
              distanceKm={loc.distanceKm}
              cached={isCachedView}
              onExplain={() => setExplainOpen(true)}
            />
          ))}
        </div>
      )}

      {status === 'ready' && withDistance.length > 0 && view === 'map' && <MapView locations={withDistance} />}

      <p className="small muted count-line">{t('dashboard.locationCount', { count: withDistance.length })}</p>

      <ConfidenceExplainer open={explainOpen} onClose={() => setExplainOpen(false)} />
    </div>
  );
}
