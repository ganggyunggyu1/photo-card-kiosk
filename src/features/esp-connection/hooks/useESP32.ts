'use client';

import { useState, useCallback, useRef } from 'react';

type Connection = 'disconnected' | 'connecting' | 'connected' | 'error';
const SERVICE_UUID = '88226896-ff14-439b-9c46-d3d424226f62';
const CHARACTERISTIC_UUID = '8399c62a-21f1-451c-9374-2829e9676f18';

export const useESP32 = () => {
  const [connectionStatus, setStatus] = useState<Connection>('disconnected');
  const [errorMessage, setError] = useState('');
  const current = useRef<BluetoothDevice | null>(null);
  const channel = useRef<BluetoothRemoteGATTCharacteristic | null>(null);

  const ready = useCallback(() => Boolean(current.current?.gatt?.connected && channel.current), []);
  const disconnect = useCallback(() => {
    const device = current.current;
    current.current = null;
    channel.current = null;
    device?.gatt?.disconnect();
    setStatus('disconnected');
    setError('');
  }, []);

  const connect = useCallback(async () => {
    setStatus('connecting');
    setError('');
    try {
      if (!navigator.bluetooth) throw new Error('블루투스를 지원하는 Chrome에서 열어 주세요.');
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ name: 'PhotoCard-Demo' }], optionalServices: [SERVICE_UUID],
      });
      current.current = device;
      const open = async () => {
        const server = await device.gatt?.connect();
        const service = await server?.getPrimaryService(SERVICE_UUID);
        const characteristic = await service?.getCharacteristic(CHARACTERISTIC_UUID);
        if (!characteristic || !server?.connected || current.current !== device) throw new Error();
        channel.current = characteristic;
        setStatus('connected');
        setError('');
        device.addEventListener('gattserverdisconnected', reconnect, { once: true });
      };
      const reconnect = async () => {
        if (current.current !== device) return;
        channel.current = null;
        setStatus('connecting');
        for (let attempt = 0; attempt < 3; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          if (current.current !== device) return;
          try {
            return await open();
          } catch {
            if (attempt === 2) {
              setStatus('error');
              setError('배출기의 전원을 확인하고 다시 연결해 주세요.');
            }
          }
        }
      };
      await open();
    } catch (error) {
      disconnect();
      setStatus('error');
      setError(error instanceof Error && error.message ? error.message : '배출기를 연결할 수 없어요.');
    }
  }, [disconnect]);

  const sendDispenseCommand = useCallback(async () => {
    const target = channel.current;
    if (!ready() || !target) return false;
    try {
      await target.writeValue(new TextEncoder().encode('DISPENSE'));
      return new TextDecoder().decode(await target.readValue()) === 'OK';
    } catch {
      return false;
    }
  }, [ready]);

  return { connectionStatus, errorMessage, ready, connect, disconnect, sendDispenseCommand };
};
