import { isPaymentMethod, PAYMENT_METHOD_LABEL_KEY } from '@/constants/payment-status';

/** The word for a payment's method on the receipt and in History: a known method in words, `mobile_money` (what the member's own in-app Tara payments are written with: 0055, 0100, 0109) as "Mobile money", any other token as written. */
export function paymentMethodText(method: string, t: (key: string) => string): string {
  if (isPaymentMethod(method)) return t(PAYMENT_METHOD_LABEL_KEY[method]);
  return method === 'mobile_money' ? t('payments.methods.mobileMoney') : method;
}
