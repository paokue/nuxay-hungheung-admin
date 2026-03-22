import type { Currency, TransactionItem } from "~/types";

export const currencyConfig: Record<Currency, { symbol: string; locale: string; decimals: number }> = {
  KIP: { symbol: "₭", locale: "lo-LA", decimals: 0 },
  THB: { symbol: "฿", locale: "th-TH", decimals: 2 },
  USD: { symbol: "$", locale: "en-US", decimals: 2 },
};

export function formatCurrency(amount: number, currency: Currency = "KIP"): string {
  const config = currencyConfig[currency];
  return new Intl.NumberFormat(config.locale, {
    style: "currency",
    currency: currency,
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-US").format(num);
}

export function formatCompactNumber(num: number): string {
  if (num >= 1000000000) {
    return (num / 1000000000).toFixed(1) + "B";
  }
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + "M";
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + "K";
  }
  return num.toString();
}

export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(dateString: string): string {
  return new Date(dateString).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Calculate monthly payment with interest
export function calculateMonthlyPayment(
  principal: number,
  months: number,
  annualInterestRate: number
): number {
  if (months === 0) return 0;
  if (annualInterestRate === 0) {
    return principal / months;
  }
  
  const monthlyRate = annualInterestRate / 100 / 12;
  const payment =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
    (Math.pow(1 + monthlyRate, months) - 1);
  
  return Math.round(payment);
}

// Calculate total paid amount
export function calculateTotalPaid(payments: { amount: number }[]): number {
  return payments.reduce((sum, p) => sum + p.amount, 0);
}

// Calculate transaction total from items
export function calculateTransactionTotal(items: TransactionItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity * item.price, 0);
}

// Calculate remaining balance
export function calculateRemainingBalance(totalPrice: number, payments: { amount: number }[]): number {
  return totalPrice - calculateTotalPaid(payments);
}
