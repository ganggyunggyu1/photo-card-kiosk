import Link from "next/link";
const NotFound = () => <main className="message">
  <h1>페이지를 찾을 수 없어요</h1><Link href="/">처음으로</Link>
</main>;
export default NotFound;
