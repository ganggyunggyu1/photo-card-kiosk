import Image from 'next/image';
import Link from 'next/link';
import { clsx as cn } from 'clsx';
import type { Stage } from '@features/coupon-scan/hooks/flow';

const COPY = {
  reading: ['바코드를 인식하고 있어요', '쿠폰을 확인할 때까지 잠시만 기다려 주세요.'],
  sending: ['포토카드를 꺼내고 있어요', '쿠폰 확인 완료 → 카드 배출 중 → 수령'],
  success: ['포토카드가 나왔어요', '아래 배출구에서 카드를 가져가세요.'],
  failed: ['카드가 나오지 않았어요', '쿠폰은 이미 처리됐어요. 이 화면을 직원에게 보여 주세요.'],
  used: ['이미 쓴 쿠폰이에요', '다른 쿠폰을 비춰 주세요.'],
  invalid: ['등록되지 않은 쿠폰이에요', '행사 쿠폰인지 확인해 주세요.'],
  unknown: ['쿠폰을 확인할 수 없어요', '다시 찍기 전에 직원에게 확인해 주세요.'],
};

interface Props {
  stage: Stage;
  children: React.ReactNode;
  admin?: React.ReactNode;
  onAdmin?: () => void;
  locked?: boolean;
  panel?: React.ReactNode;
  onReset?: () => void;
}

export const Mark = () => <Image alt="" src="/card.svg" width={48} height={48} unoptimized />;

export const Ticket = () => <div className="ticket" aria-hidden="true">
  <div className="bars" /><span>PHOTO CARD</span>
</div>;

const StageArt = ({ stage }: { stage: Exclude<Stage, 'idle'> }) => {
  if (stage !== 'sending' && stage !== 'success' && stage !== 'failed') return <Ticket />;
  return <svg aria-hidden="true" className="dispenser" viewBox="-10 -10 120 120">
    <rect y="70" width="100" height="25" rx="10" fill="var(--ink)" />
    <rect x="12" y="79" width="76" height="6" rx="3" fill="var(--paper)" />
    {stage !== 'failed' && <svg width="100" height="82" overflow="hidden">
      <image href="/card.svg" y={stage === 'sending' ? 38 : 0} width="100" height="100" />
    </svg>}
  </svg>;
};

export const Frame = ({ stage, children, panel, admin, onAdmin, locked, onReset }: Props) => {
  const demo = Boolean(panel);
  const brand = <span className="brand"><Mark />포토카드</span>;
  return <main className={cn('shell', { demo })}>
    <header>
      {onAdmin ? <button aria-label="관리자 모드 트리거" onClick={onAdmin}>{brand}</button> : brand}
      {admin}
      {!locked && <Link href={demo ? '/' : '/demo'}>{demo ? '처음으로' : '예시 보기'} ↗</Link>}
    </header>
    <section>
      <div className="intro">
        <h1>쿠폰 바코드를 비추면<br />포토카드가 나와요</h1>
        {panel ?? <p>바코드 전체가 네 모서리 안에 들어오게 해 주세요.</p>}
      </div>
      <div className="camera" data-stage={stage} role="status">
        {stage === 'idle' ? children :
          <div className="message">
            <StageArt stage={stage} />
            <strong>{COPY[stage][0]}</strong>
            <p>{COPY[stage][1]}</p>
            {onReset && <button onClick={onReset}>처음으로</button>}
          </div>}
      </div>
    </section>
    <footer>포토카드 키오스크<span>PHOTO CARD</span></footer>
  </main>;
};
