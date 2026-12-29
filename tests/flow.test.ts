import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exchange, heldCoupon } from '@features/coupon-scan/hooks/flow';
import type { CouponStatus } from '@shared/types';

const simulate = async (status: CouponStatus, connected = true, after = true, ok = true) => {
  const log: string[] = [];
  await exchange({
    ready: () => log.length ? after : connected,
    validate: async () => { log.push('server'); return status; },
    dispense: async () => { log.push('board'); return ok; },
    show: stage => log.push(stage),
  });
  return log;
};

test('연결 전에 검증하지 않고 도중에 끊기면 배출 실패를 알린다', async () => {
  assert.deepEqual(await simulate('VALID_AND_REDEEMED', false), []);
  assert.deepEqual(await simulate('VALID_AND_REDEEMED', true, false), ['reading','server','sending','failed']);
});
test('유효한 쿠폰에만 배출 명령을 한 번 보낸다', async () => {
  assert.deepEqual(await simulate('INVALID'), ['reading','server','invalid']);
  assert.deepEqual(await simulate('ALREADY_USED'), ['reading','server','used']);
  for (const ok of [true,false]) {
    assert.deepEqual(await simulate('VALID_AND_REDEEMED', true, true, ok),
      ['reading','server','sending','board',ok ? 'success' : 'failed']);
  }
});
test('들고 있는 쿠폰은 치울 때까지 다시 읽지 않는다', () => {
  const held = heldCoupon(3);
  assert.equal(held.isNew('A'), true);
  held.take('A');
  for (const code of ['A', undefined, undefined, 'A', undefined, 'A']) assert.equal(held.isNew(code), false);
  assert.equal(held.isNew('B'), true);
  for (let i = 0; i < 3; i++) assert.equal(held.isNew(), false);
  assert.equal(held.isNew('A'), true);
});
