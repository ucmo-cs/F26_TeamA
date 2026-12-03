import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, formatCurrency } from '../../api';
import ProgressBar, { repaymentProgress } from '../../components/ProgressBar';
import { useLanguage } from '../../i18n/LanguageContext';

export default function CustomerLoanDetails() {
  const { id } = useParams();
  const { t, formatDate } = useLanguage();
  const [loan, setLoan] = useState(null);
  const [payments, setPayments] = useState([]);
  const [amount, setAmount] = useState('');
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/customer/loans/${id}`)
      .then((data) => {
        setLoan(data.loan);
        setPayments(data.payments || []);
      })
      .catch((err) => setError(err.message));
  }, [id]);

  if (error && !loan) {
    return (
      <p>
        {error}. <Link to="/customer">{t('backToDashboard')}</Link>
      </p>
    );
  }

  if (!loan) return <p>{t('loading')}</p>;

  async function handlePay(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    const value = Number(amount);
    if (!value || value <= 0) {
      setError(t('payNowHint'));
      return;
    }
    if (value > Number(loan.balance)) {
      setError(t('amountOverBalance'));
      return;
    }
    setPaying(true);
    try {
      const data = await api(`/customer/loans/${id}/payments`, {
        method: 'POST',
        body: JSON.stringify({ amount: value }),
      });
      setLoan(data.loan);
      setPayments((prev) => [data.payment, ...prev]);
      setAmount('');
      setMessage(t('paymentRecorded'));
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  }

  const progress = repaymentProgress(loan);
  const paid = Math.max(0, Number(loan.original_amount) - Number(loan.balance));

  return (
    <section className="panel">
      <p className="eyebrow">{t('yourLoan')}</p>
      <h1>{t('loanNumber', { id: loan.id })}</h1>

      <ProgressBar
        value={progress}
        label={t('repaymentProgress')}
        detail={t('paidTowardGoal', {
          paid: formatCurrency(paid),
          goal: formatCurrency(loan.original_amount),
          percent: progress,
        })}
      />

      <dl className="detail-list">
        <div>
          <dt>{t('opened')}</dt>
          <dd>{formatDate(loan.date_taken)}</dd>
        </div>
        <div>
          <dt>{t('originalAmountLabel')}</dt>
          <dd>{formatCurrency(loan.original_amount)}</dd>
        </div>
        <div>
          <dt>{t('balance')}</dt>
          <dd className="emphasis">{formatCurrency(loan.balance)}</dd>
        </div>
        <div>
          <dt>{t('interestRate')}</dt>
          <dd>{loan.rate}% APR</dd>
        </div>
        <div>
          <dt>{t('minimumPayment')}</dt>
          <dd>{formatCurrency(loan.minimum_payment || loan.suggested_monthly)}</dd>
        </div>
        <div>
          <dt>{t('projectedPayoff')}</dt>
          <dd>
            {loan.projected_payoff ? formatDate(loan.projected_payoff) : t('notAvailable')}
          </dd>
        </div>
        <div>
          <dt>{t('bankAccount')}</dt>
          <dd>{loan.bank || '—'}</dd>
        </div>
      </dl>

      {Number(loan.balance) > 0 ? (
        <form id="pay" className="inline-pay" onSubmit={handlePay}>
          <h2 className="subhead">{t('makePayment')}</h2>
          <p className="muted">{t('payNowHint')}</p>
          <label htmlFor="pay-amount">{t('amount')}</label>
          <div className="inline-row">
            <input
              id="pay-amount"
              type="number"
              min="0.01"
              max={loan.balance}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
            <button type="submit" className="btn primary" disabled={paying}>
              {paying ? t('paying') : t('payNow')}
            </button>
          </div>
          <small className="field-hint">
            {t('payNowLimit', { balance: formatCurrency(loan.balance) })}
          </small>
          <p className="muted">{t('emailConfirmNote')}</p>
        </form>
      ) : (
        <p className="success">{t('paidOff')}</p>
      )}

      <h2 className="subhead">{t('recentPayments')}</h2>
      {payments.length === 0 ? (
        <p className="muted">{t('noPaymentsYet')}</p>
      ) : (
        <ul className="timeline">
          {payments.map((payment) => (
            <li key={payment.id}>
              <span>{formatDate(payment.payment_date)}</span>
              <strong>{formatCurrency(payment.amount)}</strong>
              <em>{payment.method === 'pay_now' ? t('payNow') : payment.method}</em>
            </li>
          ))}
        </ul>
      )}

      {message && <p className="success">{message}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <p>
        <Link to="/customer/schedule" className="btn ghost">
          {t('schedulePayment')}
        </Link>{' '}
        <Link to="/customer">← {t('backToDashboard')}</Link>
      </p>
    </section>
  );
}
