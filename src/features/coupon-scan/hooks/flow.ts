import type { CouponStatus } from '@shared/types';

export type Stage = 'idle' | 'reading' | 'sending' | 'success' | 'used' | 'invalid' | 'failed' | 'unknown';
interface Exchange {
  ready: () => boolean;
  validate: () => Promise<CouponStatus>;
  dispense: () => Promise<boolean>;
  show: (stage: Stage) => void;
}

export const exchange = async ({ ready, validate, dispense, show }: Exchange) => {
  if (!ready()) return;
  show('reading');
  try {
    const status = await validate();
    if (status === 'ALREADY_USED') return show('used');
    if (status === 'INVALID') return show('invalid');
    if (status !== 'VALID_AND_REDEEMED') return show('unknown');
  } catch {
    return show('unknown');
  }
  show('sending');
  try {
    show(ready() && await dispense() ? 'success' : 'failed');
  } catch {
    show('failed');
  }
};

// 손님이 쓴 쿠폰을 계속 들고 있어도 다시 읽지 않는다. 손이 떨려 몇 장 놓친 것은 치운 것으로 치지 않는다.
export const heldCoupon = (gone = 10) => {
  let coupon = '';
  let missed = 0;
  return {
    isNew: (code?: string): code is string => {
      if (code) missed = 0;
      else if (++missed >= gone) coupon = '';
      return !!code && code !== coupon;
    },
    take: (code: string) => { coupon = code; },
  };
};
