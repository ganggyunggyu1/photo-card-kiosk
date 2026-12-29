'use client';

import { useState, type MouseEvent } from 'react';
import { Frame } from '@/widgets/kiosk/Frame';
import { exchange, type Stage } from '@features/coupon-scan/hooks/flow';

const DETAILS = {
  idle: ['바코드 대기', '대기', '대기'],
  reading: ['바코드 번호 전송', '쿠폰 조회 중', '대기'],
  sending: ['DISPENSE 전송', '사용 처리 완료', '명령 수신'],
  success: ['OK 수신', '사용 처리 완료', '릴레이 작동 후 OK 응답'],
  failed: ['배출 실패 안내', '사용 처리 완료', '재작동 대기 중이라 COOLDOWN 응답'],
  used: ['이미 쓴 쿠폰 안내', '사용 기록 확인', '명령 없음'],
  invalid: ['없는 쿠폰 안내', '조회 결과 없음', '명령 없음'],
  unknown: ['직원 호출 안내', '응답 확인 불가', '명령 없음'],
};
const CHOICES = ['사용 가능', '이미 사용', '배출 실패'];
const wait = () => new Promise(resolve => setTimeout(resolve, 1600));

export const Demo = () => {
  const [stage, show] = useState<Stage>('idle');
  const [choice, select] = useState('');
  const running = stage === 'reading' || stage === 'sending';
  const start = async ({ currentTarget: { value } }: MouseEvent<HTMLButtonElement>) => {
    select(value);
    await exchange({
      ready: () => true, show,
      validate: async () => {
        await wait();
        return value === '이미 사용' ? 'ALREADY_USED' : 'VALID_AND_REDEEMED';
      },
      dispense: async () => {
        await wait();
        return value !== '배출 실패';
      },
    });
  };
  const panel = <div className="panel">
    <h2>예시 쿠폰을 골라 보세요</h2>
    <div className="choices">
      {CHOICES.map(label => <button key={label} disabled={running} value={label}
        aria-pressed={choice === label} onClick={start}><span className="bars" />{label}</button>)}
    </div>
    <dl aria-live="polite">
      {['화면','서버','보드'].map((label,index) => <div key={label}>
        <dt>{label}</dt><dd>{DETAILS[stage][index]}</dd>
      </div>)}
    </dl>
  </div>;
  return <Frame stage={stage} panel={panel}>
    <div className="message">
      <div className="guide" />
      <strong>바코드 인식 영역</strong>
      <p>예시 화면에서는 실제 카드가 나오지 않아요.</p>
    </div>
  </Frame>;
};
