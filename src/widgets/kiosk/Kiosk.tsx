'use client';

import { useCallback, useRef, useState } from 'react';
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query';
import { atom, Provider, useAtom } from 'jotai';
import axios from 'axios';
import { useESP32 } from '@features/esp-connection';
import { CameraTab } from '@features/coupon-scan';
import { exchange, heldCoupon, type Stage } from '@features/coupon-scan/hooks/flow';
import type { ValidateResponse } from '@shared/types';
import { Frame, Ticket } from '@/widgets/kiosk/Frame';

const adminAtom = atom(false);
const validate = async (couponNumber: string) => {
  const { data } = await axios.post<ValidateResponse>('/api/coupons/validate', { couponNumber }, { timeout: 10000 });
  return data.status;
};

const Scanner = ({ locked }: { locked: boolean }) => {
  const [admin, setAdmin] = useAtom(adminAtom);
  const [stage, show] = useState<Stage>('idle');
  const busy = useRef(false);
  const [held] = useState(heldCoupon);
  const taps = useRef({ last: 0, count: 0 });
  const { connectionStatus, ready, connect, disconnect, sendDispenseCommand, errorMessage } = useESP32();
  const connected = connectionStatus === 'connected';
  const connecting = connectionStatus === 'connecting';
  const { mutateAsync } = useMutation({ mutationFn: validate, networkMode: 'always', retry: false, gcTime: 0 });
  const toggle = () => {
    const now = Date.now();
    const count = now - taps.current.last < 1000 ? taps.current.count + 1 : 1;
    taps.current = { last: now, count: count % 3 };
    if (count === 3) setAdmin(value => !value);
  };
  const reset = () => {
    show('idle');
    busy.current = false;
  };
  const scan = useCallback(async (code?: string) => {
    if (!held.isNew(code) || busy.current || !ready()) return;
    busy.current = true;
    held.take(code);
    await exchange({
      ready, validate: () => mutateAsync(code), dispense: sendDispenseCommand,
      show: next => {
        show(next);
        if (['used', 'invalid', 'success'].includes(next)) {
          window.setTimeout(reset, next === 'success' ? 5000 : 3000);
        }
      },
    });
  }, [held, ready, mutateAsync, sendDispenseCommand]);
  const controls = admin && <div className="admin">
    <button disabled={connecting || stage === 'sending' || stage === 'reading'} onClick={connected ? disconnect : connect}>
      {connected ? '배출기 연결 해제' : connecting ? '연결 중' : '배출기 연결'}
    </button>
    {errorMessage && <p role="alert">{errorMessage}</p>}
  </div>;

  return <Frame stage={stage} locked={locked} onAdmin={toggle} admin={controls}
    onReset={stage === 'failed' || stage === 'unknown' ? reset : undefined}>
    {connected ? <CameraTab onScan={scan} /> : <div className="message">
      <div className="guide"><Ticket /></div>
      <strong>잠시 점검 중</strong>
      <p>배출기가 연결될 때까지 기다려 주세요.</p>
    </div>}
  </Frame>;
};

export const Kiosk = ({ locked }: { locked: boolean }) => {
  const [client] = useState(() => new QueryClient());
  return <Provider><QueryClientProvider client={client}><Scanner locked={locked} /></QueryClientProvider></Provider>;
};
