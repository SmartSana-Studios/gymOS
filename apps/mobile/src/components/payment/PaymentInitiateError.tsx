import { Banner } from '@/components/ui/Banner';

type PaymentInitiateErrorProps = {
  message: string;
  /** `warning` for a request that could not start (the cash-fallback wording is just the message), `neutral` for the suspended gym line. */
  tone: 'warning' | 'neutral';
};

/** The one inline line above the confirm button when a payment request could not start: a recoverable problem, never red. The Banner announces itself politely. Props only. */
export function PaymentInitiateError({ message, tone }: PaymentInitiateErrorProps) {
  return <Banner tone={tone} message={message} />;
}
