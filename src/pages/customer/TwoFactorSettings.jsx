import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import QRCode from 'qrcode';
import { api } from '../../api';
import { useAuth } from '../../AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';

export default function TwoFactorSettings() {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [setup, setSetup] = useState(null);
  const [confirmCode, setConfirmCode] = useState('');
  const [backupCodes, setBackupCodes] = useState(null);
  const [password, setPassword] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (location.hash !== '#two-factor') return;
    const timer = window.setTimeout(() => {
      document.getElementById('two-factor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  function fail(err) {
    setMessage('');
    setError(err.message);
  }

  async function startSetup() {
    setError('');
    setMessage('');
    setBackupCodes(null);
    setBusy(true);
    try {
      const data = await api('/customer/2fa/setup', { method: 'POST', body: '{}' });
      const qr = await QRCode.toDataURL(data.otpauthUrl, {
        margin: 1,
        width: 196,
        errorCorrectionLevel: 'M',
      });
      setSetup({ ...data, qr });
      setConfirmCode('');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function cancelSetup() {
    setBusy(true);
    setError('');
    try {
      await api('/customer/2fa/setup', { method: 'DELETE' });
      setSetup(null);
      setConfirmCode('');
      updateUser({ ...user, totpPending: false });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function confirmSetup(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const data = await api('/customer/2fa/confirm', {
        method: 'POST',
        body: JSON.stringify({ code: confirmCode }),
      });
      updateUser(data.user);
      setBackupCodes(data.backupCodes);
      setSetup(null);
      setConfirmCode('');
      setMessage(t('twoFactorEnabled'));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function disableAuthenticator(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const data = await api('/customer/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ password, code: disableCode }),
      });
      updateUser(data.user);
      setPassword('');
      setDisableCode('');
      setBackupCodes(null);
      setMessage(t('twoFactorDisabled'));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function toggleEmail(enabled) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const data = await api('/customer/2fa/email', {
        method: 'PUT',
        body: JSON.stringify({ password: emailPassword, enabled }),
      });
      updateUser(data.user);
      setEmailPassword('');
      setMessage(enabled ? t('emailCodesOn') : t('emailCodesOff'));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  const authenticatorOn = Boolean(user.totpEnabled);
  const emailOn = Boolean(user.emailTwoFactorEnabled);

  return (
    <section
      id="two-factor"
      className={`form-section${location.hash === '#two-factor' ? ' scroll-target' : ''}`}
    >
      <h2 className="subhead">{t('twoFactorHeading')}</h2>
      <p className="muted">{t('twoFactorDesc')}</p>
      <p className={authenticatorOn || emailOn ? 'success' : 'muted'}>
        {authenticatorOn || emailOn ? t('twoFactorStatusOn') : t('twoFactorStatusOff')}
      </p>

      <h3 className="subhead">{t('authenticatorApp')}</h3>
      <p className="muted">{t('authenticatorDesc')}</p>

      {!authenticatorOn && !setup && (
        <button type="button" className="btn primary" onClick={startSetup} disabled={busy}>
          {busy ? t('working') : t('setUpAuthenticator')}
        </button>
      )}

      {setup && (
        <form onSubmit={confirmSetup} className="form-grid">
          <img className="qr-code" src={setup.qr} alt={t('qrAlt')} />
          <p className="muted">{t('secretManual')}</p>
          <input readOnly value={setup.secret} aria-label={t('secretManual')} />
          <label htmlFor="confirmTotp">{t('authenticationCode')}</label>
          <input
            id="confirmTotp"
            value={confirmCode}
            onChange={(e) => setConfirmCode(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? t('verifyingCode') : t('confirmAuthenticator')}
            </button>
            <button type="button" className="btn ghost" onClick={cancelSetup} disabled={busy}>
              {t('cancel')}
            </button>
          </div>
        </form>
      )}

      {authenticatorOn && (
        <form onSubmit={disableAuthenticator} className="form-grid">
          <label htmlFor="disablePassword">{t('currentPassword')}</label>
          <input
            id="disablePassword"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <label htmlFor="disableCode">{t('authenticationCode')}</label>
          <input
            id="disableCode"
            value={disableCode}
            onChange={(e) => setDisableCode(e.target.value)}
            autoComplete="one-time-code"
            required
          />
          <small className="field-hint">{t('disableHint')}</small>
          <div className="form-actions">
            <button type="submit" className="btn ghost" disabled={busy}>
              {busy ? t('working') : t('turnOffAuthenticator')}
            </button>
          </div>
        </form>
      )}

      {backupCodes && (
        <div className="backup-codes" role="status">
          <strong>{t('backupCodesTitle')}</strong>
          <p>{t('backupCodesBody')}</p>
          <ul>
            {backupCodes.map((item) => (
              <li key={item}>
                <code>{item}</code>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3 className="subhead">{t('emailCodes')}</h3>
      <p className="muted">{t('emailCodesDesc')}</p>
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          toggleEmail(!emailOn);
        }}
      >
        <label htmlFor="emailFactorPassword">{t('currentPassword')}</label>
        <input
          id="emailFactorPassword"
          type="password"
          autoComplete="current-password"
          value={emailPassword}
          onChange={(e) => setEmailPassword(e.target.value)}
          required
        />
        <div className="form-actions">
          <button type="submit" className="btn primary" disabled={busy}>
            {emailOn ? t('turnOffEmailCodes') : t('turnOnEmailCodes')}
          </button>
        </div>
      </form>

      {message && <p className="success">{message}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
