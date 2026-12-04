import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useAuth } from '../../AuthContext';
import { api, containsDigit, digitsOnly, splitPersonName, withoutDigits } from '../../api';
import { useLanguage } from '../../i18n/LanguageContext';
import TwoFactorSettings from './TwoFactorSettings';

export default function CustomerProfile() {
  const { user, updateUser } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const names = splitPersonName(user);
  const [form, setForm] = useState({
    firstName: names.firstName,
    lastName: names.lastName,
    email: user.email || '',
    phone: user.phone || '',
    bankName: user.bankName || '',
    routingNumber: user.routingNumber || '',
    accountNumber: user.accountNumber || '',
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [nameError, setNameError] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    if (location.hash !== '#password') return;
    const timer = window.setTimeout(() => {
      document.getElementById('password')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      document.getElementById('currentPassword')?.focus({ preventScroll: true });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  const legacyBank =
    !form.bankName &&
    !form.routingNumber &&
    !form.accountNumber &&
    user.bankDetails &&
    user.bankDetails !== 'Not provided'
      ? user.bankDetails
      : '';

  function handleChange(event) {
    const { name, value } = event.target;
    if (name === 'firstName' || name === 'lastName') {
      if (containsDigit(value)) setNameError(t('nameNoNumbers'));
      else setNameError('');
      setForm({ ...form, [name]: withoutDigits(value) });
      return;
    }
    if (name === 'routingNumber') {
      setForm({ ...form, routingNumber: digitsOnly(value, 9) });
      return;
    }
    if (name === 'accountNumber') {
      setForm({ ...form, accountNumber: digitsOnly(value, 17) });
      return;
    }
    setForm({ ...form, [name]: value });
  }

  function bankProblem() {
    const name = form.bankName.trim();
    const routing = form.routingNumber.trim();
    const account = form.accountNumber.trim();
    const any = name || routing || account;
    if (!any) return '';
    if (!name || !routing || !account) return t('bankAllRequired');
    if (!/^\d{9}$/.test(routing)) return t('routingInvalid');
    if (!/^\d{4,17}$/.test(account)) return t('accountInvalid');
    return '';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    const bankError = bankProblem();
    if (bankError) {
      setError(bankError);
      return;
    }
    const hadBank = Boolean(user.bankName || user.routingNumber || user.accountNumber);
    const clearing =
      hadBank &&
      !form.bankName.trim() &&
      !form.routingNumber.trim() &&
      !form.accountNumber.trim();
    setLoading(true);
    try {
      const data = await api('/customer/profile', {
        method: 'PUT',
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          name: `${form.firstName.trim()} ${form.lastName.trim()}`,
          email: form.email.trim(),
          phone: form.phone.trim(),
          bankName: form.bankName.trim(),
          routingNumber: form.routingNumber.trim(),
          accountNumber: form.accountNumber.trim(),
          clearBank: clearing,
        }),
      });
      updateUser(data.user);
      setMessage(t('profileUpdated'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handlePasswordChange(event) {
    setPasswords({ ...passwords, [event.target.name]: event.target.value });
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');
    if (passwords.newPassword.length < 6) {
      setPasswordError(t('passwordTooShort'));
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError(t('passwordMismatch'));
      return;
    }
    setPasswordLoading(true);
    try {
      const data = await api('/customer/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        }),
      });
      if (data.user) updateUser(data.user);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordMessage(t('passwordUpdated'));
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <section className="panel">
      <p className="eyebrow">{t('account')}</p>
      <h1>{t('editInfo')}</h1>
      <p className="muted">{t('editInfoDesc')}</p>

      <form onSubmit={handleSubmit} className="form-grid">
        <div>
          <label htmlFor="firstName">{t('firstName')}</label>
          <input
            id="firstName"
            name="firstName"
            value={form.firstName}
            onChange={handleChange}
            autoComplete="given-name"
            required
          />
        </div>
        <div>
          <label htmlFor="lastName">{t('lastName')}</label>
          <input
            id="lastName"
            name="lastName"
            value={form.lastName}
            onChange={handleChange}
            autoComplete="family-name"
            required
          />
          <small className="field-hint">{t('nameLettersOnly')}</small>
          {nameError && <p className="field-error">{nameError}</p>}
        </div>
        <div>
          <label htmlFor="email">{t('email')}</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label htmlFor="phone">{t('phone')}</label>
          <input id="phone" name="phone" type="tel" value={form.phone} onChange={handleChange} />
        </div>
        <div>
          <label>{t('username')}</label>
          <input value={user.username} disabled />
        </div>

        <h2 className="subhead">{t('bankAccount')}</h2>
        {legacyBank && <p className="muted">{t('bankOnFile', { details: legacyBank })}</p>}
        <div>
          <label htmlFor="bankName">{t('bankName')}</label>
          <input
            id="bankName"
            name="bankName"
            value={form.bankName}
            onChange={handleChange}
            autoComplete="organization"
          />
        </div>
        <div>
          <label htmlFor="routingNumber">{t('routingNumber')}</label>
          <input
            id="routingNumber"
            name="routingNumber"
            inputMode="numeric"
            autoComplete="off"
            value={form.routingNumber}
            onChange={handleChange}
            placeholder="021000021"
          />
          <small className="field-hint">{t('routingHint')}</small>
        </div>
        <div>
          <label htmlFor="accountNumber">{t('accountNumber')}</label>
          <input
            id="accountNumber"
            name="accountNumber"
            inputMode="numeric"
            autoComplete="off"
            value={form.accountNumber}
            onChange={handleChange}
          />
          <small className="field-hint">{t('accountHint')}</small>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn primary" disabled={loading}>
            {loading ? t('saving') : t('saveChanges')}
          </button>
        </div>
      </form>

      {message && <p className="success">{message}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form
        id="password"
        onSubmit={handlePasswordSubmit}
        className={`form-grid form-section${location.hash === '#password' ? ' scroll-target' : ''}`}
      >
        <h2 className="subhead">{t('changePassword')}</h2>
        <p className="muted">{t('changePasswordDesc')}</p>
        <div>
          <label htmlFor="currentPassword">{t('currentPassword')}</label>
          <input
            id="currentPassword"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            value={passwords.currentPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <div>
          <label htmlFor="newPassword">{t('newPassword')}</label>
          <input
            id="newPassword"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={passwords.newPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <div>
          <label htmlFor="confirmPassword">{t('confirmPassword')}</label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={6}
            value={passwords.confirmPassword}
            onChange={handlePasswordChange}
            required
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn primary" disabled={passwordLoading}>
            {passwordLoading ? t('updatingPassword') : t('updatePassword')}
          </button>
        </div>
      </form>

      {passwordMessage && <p className="success">{passwordMessage}</p>}
      {passwordError && (
        <p className="error" role="alert">
          {passwordError}
        </p>
      )}

      <TwoFactorSettings />
    </section>
  );
}
