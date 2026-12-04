import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { useLanguage } from '../i18n/LanguageContext';

export default function Login({ role }) {
  const isAdmin = role === 'admin';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challenge, setChallenge] = useState(null);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const { login, completeLogin } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  function describeChallenge(data) {
    if (data.emailSent && data.emailDelivered) {
      return t('codeEmailed', { email: data.emailHint });
    }
    if (data.emailSent) {
      return t('codeLogged', { email: data.emailHint });
    }
    const methods = data.methods || [];
    if (methods.includes('totp') && methods.includes('email')) return t('enterAuthOrEmail');
    return t('enterAuthCode');
  }

  async function handleLogin(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(username, password, role);
      if (data.twoFactorRequired) {
        setChallenge(data);
        setCode('');
        setInfo(describeChallenge(data));
        return;
      }
      navigate(isAdmin ? '/admin' : '/customer');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCode(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/2fa/verify', {
        method: 'POST',
        body: JSON.stringify({ challengeToken: challenge.challengeToken, code }),
      });
      completeLogin(data.token, data.user);
      navigate(isAdmin ? '/admin' : '/customer');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function sendEmailCode() {
    setError('');
    setSending(true);
    try {
      const data = await api('/auth/2fa/email', {
        method: 'POST',
        body: JSON.stringify({ challengeToken: challenge.challengeToken }),
      });
      setInfo(data.mailed ? t('codeEmailed', { email: data.emailHint }) : t('codeLogged', { email: data.emailHint }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (challenge) {
    const methods = challenge.methods || [];
    return (
      <section className="panel auth-panel">
        <p className="eyebrow">{t('twoFactorStep')}</p>
        <h1>{t('twoFactorTitle')}</h1>
        <p className="muted">{info}</p>

        <form onSubmit={handleCode}>
          <label htmlFor="code">{t('authenticationCode')}</label>
          <input
            id="code"
            aria-label={t('authenticationCode')}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            inputMode="text"
            autoComplete="one-time-code"
            autoFocus
            required
          />

          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? t('verifyingCode') : t('verifyCode')}
          </button>
        </form>

        {methods.includes('email') && (
          <p className="switch-portal">
            <button type="button" className="linkish" onClick={sendEmailCode} disabled={sending}>
              {sending ? t('sendingCode') : t('emailMeCode')}
            </button>
          </p>
        )}

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <p className="switch-portal">
          <button
            type="button"
            className="linkish"
            onClick={() => {
              setChallenge(null);
              setCode('');
              setError('');
              setInfo('');
            }}
          >
            {t('useDifferentAccount')}
          </button>
        </p>
      </section>
    );
  }

  return (
    <section className="panel auth-panel">
      <p className="eyebrow">{isAdmin ? t('staffAccess') : t('userAccess')}</p>
      <h1>{isAdmin ? t('adminLoginTitle') : t('customerLoginTitle')}</h1>
      <p className="muted">{isAdmin ? t('adminLoginDesc') : t('customerLoginDesc')}</p>

      <form onSubmit={handleLogin}>
        <label htmlFor="username">{t('username')}</label>
        <input
          id="username"
          aria-label={t('username')}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
        />

        <label htmlFor="password">{t('password')}</label>
        <input
          id="password"
          aria-label={t('password')}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <button type="submit" className="btn primary" disabled={loading}>
          {loading ? t('signingIn') : t('signIn')}
        </button>
      </form>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="demo-hint">
        <p>
          {t('username')}:{' '}
          <code>{isAdmin ? 'admin' : 'collin, tyreek, or patrick'}</code>
        </p>
        <p>
          {t('password')}: <code>{isAdmin ? 'admin123' : 'customer123'}</code>
        </p>
      </div>

      <p className="switch-portal">
        {isAdmin ? (
          <Link to="/customer/login">{t('customerLogin')}</Link>
        ) : (
          <Link to="/admin/login">{t('adminLogin')}</Link>
        )}
      </p>
    </section>
  );
}
