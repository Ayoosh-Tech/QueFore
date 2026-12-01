import { Link } from 'react-router-dom';
import { Building2, Fuel, Pill, Hospital, Search, ListChecks, Route, ShieldCheck } from 'lucide-react';
import { useT } from '../i18n/LanguageContext.jsx';

export default function Landing() {
  const { t } = useT();
  const steps = [
    { icon: Search, title: t('landing.step1Title'), text: t('landing.step1Text') },
    { icon: ListChecks, title: t('landing.step2Title'), text: t('landing.step2Text') },
    { icon: Route, title: t('landing.step3Title'), text: t('landing.step3Text') }
  ];
  const services = [
    { icon: Building2, label: t('categories.bank'), cat: 'bank' },
    { icon: Fuel, label: t('categories.fuel'), cat: 'fuel' },
    { icon: Pill, label: t('categories.pharmacy'), cat: 'pharmacy' },
    { icon: Hospital, label: t('categories.hospital'), cat: 'hospital' }
  ];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">{t('landing.pilot')}</p>
            <h1>{t('landing.title')}</h1>
            <p className="lead">{t('landing.subtitle')}</p>
            <div className="hero-actions">
              <Link to="/dashboard" className="btn btn-primary btn-lg">{t('landing.cta')}</Link>
              <span className="small muted">{t('landing.noRegistration')}</span>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="q-mark">Q</div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="service-grid">
          {services.map(({ icon: Icon, label, cat }) => (
            <Link key={cat} to={`/dashboard?category=${cat}`} className="card service-card">
              <Icon size={28} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="steps">
          {steps.map(({ icon: Icon, title, text }, i) => (
            <article key={title} className="card step">
              <span className="step-num">{i + 1}</span>
              <Icon size={24} aria-hidden="true" />
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="card trust-banner">
          <ShieldCheck size={32} aria-hidden="true" />
          <div>
            <h2>{t('landing.trustTitle')}</h2>
            <p>{t('landing.trustText')}</p>
          </div>
        </div>
      </section>
    </>
  );
}
