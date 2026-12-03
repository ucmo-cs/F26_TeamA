import { Link } from 'react-router';
import { useLanguage } from '../i18n/LanguageContext';

function BalancePreview() {
  return (
    <div className="preview preview-balance" aria-hidden="true">
      <div className="preview-figure">$8,350</div>
      <div className="preview-track"><i style={{ width: '68%' }} /></div>
      <div className="preview-track"><i style={{ width: '41%' }} /></div>
    </div>
  );
}

function SchedulePreview() {
  const days = ['12', '13', '14', '15', '16'];
  return (
    <div className="preview preview-schedule" aria-hidden="true">
      {days.map((day) => (
        <span key={day} className={day === '14' ? 'is-picked' : undefined}>
          {day}
        </span>
      ))}
    </div>
  );
}

function PayPreview() {
  return (
    <div className="preview preview-pay" aria-hidden="true">
      <div className="preview-figure">$250</div>
      <div className="preview-pill" />
    </div>
  );
}

function AccountPreview() {
  return (
    <div className="preview preview-account" aria-hidden="true">
      <span className="preview-avatar" />
      <div>
        <i />
        <i />
      </div>
    </div>
  );
}

const features = [
  {
    icon: '/feature-balance.svg',
    title: 'homeFeatureBalance',
    points: ['homeFeatureBalance1', 'homeFeatureBalance2'],
    preview: BalancePreview,
  },
  {
    icon: '/feature-schedule.svg',
    title: 'homeFeatureSchedule',
    points: ['homeFeatureSchedule1', 'homeFeatureSchedule2'],
    preview: SchedulePreview,
  },
  {
    icon: '/feature-pay.svg',
    title: 'homeFeaturePay',
    points: ['homeFeaturePay1', 'homeFeaturePay2'],
    preview: PayPreview,
  },
  {
    icon: '/feature-account.svg',
    title: 'homeFeatureAccount',
    points: ['homeFeatureAccount1', 'homeFeatureAccount2'],
    preview: AccountPreview,
  },
];

export default function Home() {
  const { t } = useLanguage();

  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">{t('homeEyebrow')}</p>
        <h1 className="logo-lockup">
          <img src="/logo.svg" alt="" />
          <span>{t('appName')}</span>
        </h1>
        <p className="lede">{t('homeLede')}</p>
        <div className="cta-row">
          <Link className="btn primary" to="/customer/login">
            {t('customerLogin')}
          </Link>
          <Link className="btn ghost" to="/admin/login">
            {t('adminLogin')}
          </Link>
        </div>
      </section>

      <ul className="feature-list">
        {features.map((feature) => {
          const Preview = feature.preview;
          return (
            <li key={feature.title} className="feature-item">
              <div className="feature-copy">
                <img src={feature.icon} alt="" />
                <div>
                  <h2>{t(feature.title)}</h2>
                  <ul>
                    {feature.points.map((point) => (
                      <li key={point}>{t(point)}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <Preview />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
