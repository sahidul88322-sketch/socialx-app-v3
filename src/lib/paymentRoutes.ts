export type PaymentScreenId =
  | 'PaymentAccountScreen'
  | 'BankTransferScreen'
  | 'AccountHolderScreen'
  | 'BankNameScreen'
  | 'BankAccountNumberScreen'
  | 'ConfirmBankAccountScreen'
  | 'IFSCCodeScreen'
  | 'BankCountryScreen'
  | 'BankCurrencyScreen'
  | 'ReviewBankDetailsScreen'
  | 'ConfirmSaveScreen'
  | 'PaymentAccountDashboard'
  | 'UpdateBankDetailsScreen'
  | 'ConfirmUpdateScreen'
  | 'ResetConfirmationScreen'
  | 'UpdateSuccessScreen'
  | 'PanCardDetailsScreen'
  | 'TaxInformationScreen'
  | 'AddressDetailsScreen'
  | 'ReviewVerifyScreen'
  | 'VerificationDashboardScreen'
  | 'DateOfBirthScreen';

export const PAYMENT_SCREEN_PATHS: Record<PaymentScreenId, string> = {
  PaymentAccountScreen: '/payment-account',
  BankTransferScreen: '/payment-account/bank-transfer',
  AccountHolderScreen: '/payment-account/account-holder',
  BankNameScreen: '/payment-account/bank-name',
  BankAccountNumberScreen: '/payment-account/account-number',
  ConfirmBankAccountScreen: '/payment-account/confirm-account-number',
  IFSCCodeScreen: '/payment-account/ifsc-code',
  BankCountryScreen: '/payment-account/bank-country',
  BankCurrencyScreen: '/payment-account/bank-currency',
  ReviewBankDetailsScreen: '/payment-account/review',
  ConfirmSaveScreen: '/payment-account/confirm-save',
  PaymentAccountDashboard: '/payment-account/dashboard',
  UpdateBankDetailsScreen: '/payment-account/update',
  ConfirmUpdateScreen: '/payment-account/confirm-update',
  ResetConfirmationScreen: '/payment-account/reset-confirm',
  UpdateSuccessScreen: '/payment-account/update-success',
  PanCardDetailsScreen: '/payment-account/pan-card',
  TaxInformationScreen: '/payment-account/tax-info',
  AddressDetailsScreen: '/payment-account/address-details',
  ReviewVerifyScreen: '/payment-account/review-verify',
  VerificationDashboardScreen: '/payment-account/verification-dashboard',
  DateOfBirthScreen: '/payment-account/date-of-birth',
};

const PATH_TO_SCREEN: Record<string, PaymentScreenId> = Object.entries(
  PAYMENT_SCREEN_PATHS
).reduce(
  (acc, [screenId, path]) => {
    acc[path] = screenId as PaymentScreenId;
    return acc;
  },
  {} as Record<string, PaymentScreenId>
);

export function resolvePaymentScreenFromPath(pathname: string): PaymentScreenId | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_SCREEN[clean] ?? null;
}

export function isPaymentAccountPath(pathname: string): boolean {
  return resolvePaymentScreenFromPath(pathname) !== null;
}

export function pushPaymentScreenRoute(screen: PaymentScreenId, replace = false): void {
  if (typeof window === 'undefined') return;
  const target = PAYMENT_SCREEN_PATHS[screen];
  if (window.location.pathname === target) return;
  if (replace) {
    window.history.replaceState({ paymentScreen: screen }, '', target);
  } else {
    window.history.pushState({ paymentScreen: screen }, '', target);
  }
}

export interface BankDraftState {
  accountHolderName: string;
  bankName: string;
  bankAccountNumber: string;
  confirmBankAccountNumber: string;
  ifscCode: string;
  bankCountry: string;
  bankCurrency: string;
  keepExistingAccountNumber?: boolean;
  existingAccountMasked?: string;
}

export const EMPTY_BANK_DRAFT: BankDraftState = {
  accountHolderName: '',
  bankName: '',
  bankAccountNumber: '',
  confirmBankAccountNumber: '',
  ifscCode: '',
  bankCountry: '',
  bankCurrency: '',
  keepExistingAccountNumber: false,
  existingAccountMasked: '',
};

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const TAX_ID_TYPES = [
  'PAN (Permanent Account Number)',
  'TIN (Taxpayer Identification Number)',
  'GSTIN',
  'SSN (Social Security Number)',
  'EIN (Employer Identification Number)',
  'VAT Registration Number',
  'National Tax ID',
  'Other',
] as const;

export function maskBankAccountStrict(raw?: string | null): string {
  const clean = (raw || '').replace(/\s+/g, '').trim();
  if (!clean) return 'Not provided';
  if (clean.length <= 4) return '••••';
  const last4 = clean.slice(-4);
  return `•••• •••• ${last4}`;
}

export function maskPanStrict(raw?: string | null): string {
  const clean = (raw || '').replace(/\s+/g, '').trim().toUpperCase();
  if (!clean) return 'Not provided';
  if (clean.length <= 4) return '••••';
  const last5 = clean.slice(-5);
  return `•••••${last5}`;
}

export function maskTaxIdStrict(raw?: string | null): string {
  const clean = (raw || '').replace(/\s+/g, '').trim().toUpperCase();
  if (!clean) return 'Not provided';
  if (clean.length <= 4) return '••••';
  const last4 = clean.slice(-4);
  return `•••• •••• ${last4}`;
}

export function getDaysInMonth(year: number, month1To12: number): number {
  if (!month1To12 || month1To12 < 1 || month1To12 > 12) return 31;
  const safeYear = year >= 1900 ? year : 2000;
  return new Date(safeYear, month1To12, 0).getDate();
}

export function formatDobDDMMYYYY(day: number, month: number, year: number): string {
  if (!day || !month || !year) return '';
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${dd}/${mm}/${year}`;
}

export function formatDobIsoYYYYMMDD(day: number, month: number, year: number): string {
  if (!day || !month || !year) return '';
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function parseDobParts(raw?: string | null): {
  day: number;
  month: number;
  year: number;
} | null {
  const clean = (raw || '').trim();
  if (!clean) return null;
  // Support DD/MM/YYYY
  const dmy = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= getDaysInMonth(year, month)) {
      return { day, month, year };
    }
  }
  // Support YYYY-MM-DD
  const ymd = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= getDaysInMonth(year, month)) {
      return { day, month, year };
    }
  }
  return null;
}

export function isAtLeast18YearsOld(day: number, month: number, year: number): boolean {
  if (!day || !month || !year) return false;
  const maxDay = getDaysInMonth(year, month);
  if (month < 1 || month > 12 || day < 1 || day > maxDay) return false;
  const today = new Date();
  const dob = new Date(year, month - 1, day);
  if (Number.isNaN(dob.getTime())) return false;
  const age =
    today.getFullYear() -
    dob.getFullYear() -
    (today.getMonth() < dob.getMonth() ||
    (today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate())
      ? 1
      : 0);
  return age >= 18 && year >= 1920;
}
