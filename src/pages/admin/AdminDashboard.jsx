import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api, formatCurrency, formatDisplayDate } from '../../api';
import { useLanguage } from '../../i18n/LanguageContext';

const emptyFilters = {
  query: '',
  minBalance: '',
  maxBalance: '',
  minOriginal: '',
  maxOriginal: '',
  sort: 'name',
};

function parseAmount(value) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [loans, setLoans] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(emptyFilters);

  useEffect(() => {
    api('/admin/loans')
      .then((data) => setLoans(data.loans))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function deleteLoan(id) {
    if (!confirm(t('deleteConfirm'))) return;
    try {
      await api(`/admin/loans/${id}`, { method: 'DELETE' });
      setLoans((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  function updateFilter(key, value) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  const active = useMemo(() => loans.filter((l) => l.balance > 0), [loans]);

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minBal = parseAmount(filters.minBalance);
    const maxBal = parseAmount(filters.maxBalance);
    const minOrig = parseAmount(filters.minOriginal);
    const maxOrig = parseAmount(filters.maxOriginal);

    let list = active.filter((loan) => {
      if (q) {
        const hay = `${loan.name || ''} ${loan.email || ''} ${loan.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const balance = Number(loan.balance);
      const original = Number(loan.original_amount);
      if (minBal != null && balance < minBal) return false;
      if (maxBal != null && balance > maxBal) return false;
      if (minOrig != null && original < minOrig) return false;
      if (maxOrig != null && original > maxOrig) return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (filters.sort) {
        case 'balance-desc':
          return Number(b.balance) - Number(a.balance);
        case 'balance-asc':
          return Number(a.balance) - Number(b.balance);
        case 'original-desc':
          return Number(b.original_amount) - Number(a.original_amount);
        case 'original-asc':
          return Number(a.original_amount) - Number(b.original_amount);
        case 'newest':
          return String(b.date_taken || '').localeCompare(String(a.date_taken || ''));
        case 'oldest':
          return String(a.date_taken || '').localeCompare(String(b.date_taken || ''));
        case 'name':
        default:
          return String(a.name || '').localeCompare(String(b.name || ''));
      }
    });

    return list;
  }, [active, filters]);

  const totalOwed = filtered.reduce((sum, l) => sum + Number(l.balance), 0);
  const filtersActive =
    filters.query ||
    filters.minBalance ||
    filters.maxBalance ||
    filters.minOriginal ||
    filters.maxOriginal ||
    filters.sort !== 'name';

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">{t('adminPortal')}</p>
          <h1>{t('outstandingLoans')}</h1>
          <p className="muted">{t('outstandingDesc')}</p>
        </div>
        <Link className="btn primary" to="/admin/loans/new">
          {t('createLoan')}
        </Link>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span className="stat-label">{t('activeLoans')}</span>
          <span className="stat-value">{filtered.length}</span>
        </div>
        <div className="stat">
          <span className="stat-label">{t('totalOutstanding')}</span>
          <span className="stat-value">{formatCurrency(totalOwed)}</span>
        </div>
      </div>

      <div className="filter-bar" role="search" aria-label={t('filterLoans')}>
        <div className="filter-field filter-field-grow">
          <label htmlFor="filter-query">{t('filterCustomer')}</label>
          <input
            id="filter-query"
            type="search"
            placeholder={t('filterCustomerPlaceholder')}
            value={filters.query}
            onChange={(e) => updateFilter('query', e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-min-balance">{t('minBalance')}</label>
          <input
            id="filter-min-balance"
            type="number"
            min="0"
            step="100"
            placeholder="0"
            value={filters.minBalance}
            onChange={(e) => updateFilter('minBalance', e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-max-balance">{t('maxBalance')}</label>
          <input
            id="filter-max-balance"
            type="number"
            min="0"
            step="100"
            placeholder="∞"
            value={filters.maxBalance}
            onChange={(e) => updateFilter('maxBalance', e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-min-original">{t('minOriginal')}</label>
          <input
            id="filter-min-original"
            type="number"
            min="0"
            step="100"
            placeholder="0"
            value={filters.minOriginal}
            onChange={(e) => updateFilter('minOriginal', e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-max-original">{t('maxOriginal')}</label>
          <input
            id="filter-max-original"
            type="number"
            min="0"
            step="100"
            placeholder="∞"
            value={filters.maxOriginal}
            onChange={(e) => updateFilter('maxOriginal', e.target.value)}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="filter-sort">{t('sortBy')}</label>
          <select
            id="filter-sort"
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
          >
            <option value="name">{t('sortName')}</option>
            <option value="balance-desc">{t('sortBalanceHigh')}</option>
            <option value="balance-asc">{t('sortBalanceLow')}</option>
            <option value="original-desc">{t('sortOriginalHigh')}</option>
            <option value="original-asc">{t('sortOriginalLow')}</option>
            <option value="newest">{t('sortNewest')}</option>
            <option value="oldest">{t('sortOldest')}</option>
          </select>
        </div>
        {filtersActive && (
          <div className="filter-field filter-actions">
            <label>&nbsp;</label>
            <button type="button" className="btn ghost" onClick={() => setFilters(emptyFilters)}>
              {t('clearFilters')}
            </button>
          </div>
        )}
      </div>

      {loading && <p>{t('loadingLoans')}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="loan-grid">
        {filtered.map((loan) => (
          <article key={loan.id} className="loan-card">
            <header>
              <h2>{loan.name}</h2>
              <span className="badge">{loan.rate}% APR</span>
            </header>
            <dl className="meta">
              <div>
                <dt>{t('opened')}</dt>
                <dd>{formatDisplayDate(loan.date_taken)}</dd>
              </div>
              <div>
                <dt>{t('original')}</dt>
                <dd>{formatCurrency(loan.original_amount)}</dd>
              </div>
              <div>
                <dt>{t('stillOwed')}</dt>
                <dd className="emphasis">{formatCurrency(loan.balance)}</dd>
              </div>
              <div>
                <dt>{t('estPayoff')}</dt>
                <dd>{loan.projected_payoff_display || t('scheduleAPayment')}</dd>
              </div>
            </dl>
            <div className="card-actions">
              <Link className="btn ghost" to={`/admin/loans/${loan.id}`}>
                {t('viewDetails')}
              </Link>
              <button type="button" className="btn danger" onClick={() => deleteLoan(loan.id)}>
                {t('delete')}
              </button>
            </div>
          </article>
        ))}
      </div>

      {!loading && active.length === 0 && <p className="empty">{t('noOutstanding')}</p>}
      {!loading && active.length > 0 && filtered.length === 0 && (
        <p className="empty">{t('noFilterMatches')}</p>
      )}
    </div>
  );
}
