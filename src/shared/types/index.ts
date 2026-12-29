import { COUPON_STATUS } from '../lib/constants';

export type CouponStatus = (typeof COUPON_STATUS)[keyof typeof COUPON_STATUS];

export interface ValidateResponse {
  status: CouponStatus;
  redeemedAt?: string;
  error?: string;
}
