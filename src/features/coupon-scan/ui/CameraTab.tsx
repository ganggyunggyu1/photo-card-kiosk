'use client';

import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => {
      detect: (video: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
    };
  }
}

export const CameraTab = ({ onScan }: { onScan: (code?: string) => void }) => {
  const video = useRef<HTMLVideoElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState('opening');
  const retry = () => {
    setState('opening');
    setAttempt(value => value + 1);
  };

  useEffect(() => {
    const screen = video.current;
    let stream: MediaStream | undefined;
    let timer: number;
    let closed = false;
    const stop = () => {
      closed = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
    const fail = () => {
      if (!closed) setState('blocked');
      stop();
    };
    const start = async () => {
      if (!window.BarcodeDetector || !screen) return setState('unsupported');
      try {
        const detector = new window.BarcodeDetector({
          formats: ['code_128', 'code_39', 'ean_13', 'ean_8', 'upc_a', 'upc_e'],
        });
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (closed) return stop();
        stream.getVideoTracks()[0].addEventListener('ended', fail);
        screen.srcObject = stream;
        await screen.play();
        if (closed) return;
        setState('ready');
        const scan = async () => {
          try {
            if (screen.readyState >= 2) {
              const [barcode] = await detector.detect(screen);
              if (closed) return;
              onScan(barcode?.rawValue);
            }
            timer = window.setTimeout(scan, 100);
          } catch {
            fail();
          }
        };
        await scan();
      } catch {
        fail();
      }
    };
    void start();
    return stop;
  }, [attempt, onScan]);

  if (state === 'blocked' || state === 'unsupported') {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return <div className="message" role="alert">
      <strong>{state === 'blocked' ? '카메라를 켤 수 없어요' : '바코드를 읽을 수 없는 브라우저예요'}</strong>
      {state === 'blocked' && <p>{ios ? 'iOS 설정에서 카메라를 허용해 주세요.' : '카메라 권한을 허용해 주세요.'}</p>}
      <p>계속 안 되면 직원을 불러 주세요.</p>
      <button onClick={retry}>다시 시도</button>
    </div>;
  }
  return <div className="viewfinder">
    <video ref={video} muted playsInline autoPlay />
    {state === 'opening' ? <strong>카메라를 켜고 있어요</strong> : <div className="guide" />}
  </div>;
};
