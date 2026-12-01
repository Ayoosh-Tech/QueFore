import { HelpCircle } from 'lucide-react';
import { useT } from '../i18n/LanguageContext.jsx';
import { STATUS_CLASS, CONFIDENCE_CLASS } from '../lib/format.js';

export function QueueStatus({ status }) {
  const { t } = useT();
  return (
    <span className={`chip ${STATUS_CLASS[status] || 'status-unknown'}`}>
      {t(`queue.${status === 'unknown' ? 'unknown' : status}`)}
    </span>
  );
}

export function ConfidenceBadge({ confidence, onExplain }) {
  const { t } = useT();
  return (
    <button
      type="button"
      className={`chip conf ${CONFIDENCE_CLASS[confidence]}`}
      onClick={onExplain}
      aria-label={t('confidence.explainTitle')}
    >
      {t(`confidence.${confidence}`)}
      {onExplain && <HelpCircle size={14} aria-hidden="true" />}
    </button>
  );
}

// "12 min ago" / "2 h ago" / "just now", translated.
export function AgeText({ minutes }) {
  const { t } = useT();
  if (minutes == null) return null;
  if (minutes < 1) return <>{t('queue.justNow')}</>;
  if (minutes < 60) return <>{t('queue.ago', { time: t('queue.minutes', { count: Math.round(minutes) }) })}</>;
  return <>{t('queue.ago', { time: t('queue.hours', { count: Math.round(minutes / 60) }) })}</>;
}

export function ConfidenceExplainer({ open, onClose }) {
  const { t } = useT();
  if (!open) return null;
  const levels = ['low', 'medium', 'high'];
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="explain-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="explain-title">{t('confidence.explainTitle')}</h2>
        <p>{t('confidence.explainIntro')}</p>
        <ul className="explain-list">
          {levels.map((l) => (
            <li key={l}>
              <ConfidenceBadge confidence={l} />
              <span>{t(`confidence.${l}Text`)}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">{t('confidence.notVerified')}</p>
        <button type="button" className="btn btn-primary" onClick={onClose}>{t('common.close')}</button>
      </div>
    </div>
  );
}
