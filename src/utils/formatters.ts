import type { SalesTransaction } from '../types/analytics.ts';

export function formatCurrency(value: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(1)} L`;
    }
    if (abs >= 1_000) {
      return `${sign}₹${(abs / 1_000).toFixed(0)}K`;
    }
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-IN').format(value);
}

export function exportTransactionsToCsv(
  transactions: SalesTransaction[],
  filename = 'meridian-india-sales-report.csv'
) {
  const headers = [
    'ID',
    'Date',
    'Quarter',
    'Account',
    'State',
    'Zone',
    'City',
    'Product Line',
    'Channel',
    'Segment',
    'Amount (INR)',
    'Cost (INR)',
    'Margin (%)',
    'Units',
    'Status',
  ];
  const escape = (v: string | number) => {
    const str = String(v);
    return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows = transactions.map((tx) =>
    [
      tx.id,
      tx.date,
      tx.quarter,
      tx.account,
      tx.state,
      tx.zone,
      tx.city,
      tx.productLine,
      tx.channel,
      tx.segment,
      tx.amount,
      tx.cost,
      tx.marginPct,
      tx.units,
      tx.status,
    ]
      .map(escape)
      .join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
