import { Link } from 'react-router-dom';
import { MapPin, Clock } from 'lucide-react';
import { useT } from '../i18n/LanguageContext.jsx';
import { QueueStatus, ConfidenceBadge, AgeText } from './StatusBadges.jsx';

export default function LocationCard({ location, distanceKm, cached, onExplain }) {
  const { t } = useT();
  const s = location.summary;
  return (
    <article className="card location-card">
      <div className="location-card-head">
        <span className="category-tag">{t(`categories.${location.category}`)}</span>
        {location.isDemo && <span className="demo-badge">{t('detail.demoBadge')}</span>}
        {cached && <span className="cache-badge">{t('detail.cachedBadge')}</span>}
      </div>
      <h3 className="location-name">
        <Link to={`/locations/${location.id}`}>{location.name}</Link>
      </h3>
      <p className="muted small"><MapPin size={14} aria-hidden="true" /> {location.area}{distanceKm != null && ` · ${t('detail.distance', { km: distanceKm.toFixed(1) })}`}</p>

      <div className="chip-row">
        <QueueStatus status={s.status} />
        {s.status !== 'unknown' && <ConfidenceBadge confidence={s.confidence} onExplain={onExplain} />}
      </div>

      <p className="small muted">
        {s.status === 'unknown' ? t('queue.unknownText') : (
          <>
            <Clock size={14} aria-hidden="true" /> <AgeText minutes={s.lastReportAgeMinutes} />
            {s.estimatedWaitMinutes != null && <> · {t('queue.estWait')}: {t('queue.minutes', { count: s.estimatedWaitMinutes })}</>}
          </>
        )}
      </p>
    </article>
  );
}
