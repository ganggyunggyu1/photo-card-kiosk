import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/coupons/validate/route';

test('기기 인증은 DB 연결과 입력 검사보다 먼저 실행한다', async () => {
  const request = (key = '') => POST(new NextRequest('http://localhost/api/coupons/validate', {
    method: 'POST', headers: { 'x-kiosk-key': key }, body: '{}',
  }));
  process.env.KIOSK_DEVICE_KEY = 'test-only';
  assert.equal((await request()).status, 401);
  assert.equal((await request('wrong')).status, 401);
  assert.equal((await request('test-only')).status, 400);
  delete process.env.KIOSK_DEVICE_KEY;
  assert.equal((await request()).status, 400);
});
