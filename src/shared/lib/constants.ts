// Coupon Validation Status
export const COUPON_STATUS = {
  INVALID: 'INVALID',
  ALREADY_USED: 'ALREADY_USED',
  VALID_AND_REDEEMED: 'VALID_AND_REDEEMED',
} as const;

export type CouponStatus = (typeof COUPON_STATUS)[keyof typeof COUPON_STATUS];
