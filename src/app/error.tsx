'use client';

const ErrorPage = ({ reset }: { reset: () => void }) => <main className="message">
  <h1>화면을 열 수 없어요</h1><button onClick={reset}>다시 시도</button>
</main>;
export default ErrorPage;
