import type { Viewport } from 'next';
import { Demo, Kiosk } from '@/widgets/kiosk';

type Props = { searchParams: Promise<{ kiosk?: string; demo?: string }> };

export const generateViewport = async ({ searchParams }: Props): Promise<Viewport> => {
  const { kiosk } = await searchParams;
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover',
    ...(kiosk === '1' && { maximumScale: 1, userScalable: false }) };
};

const Home = async ({ searchParams }: Props) => {
  const { kiosk, demo } = await searchParams;
  return kiosk !== '1' && demo === '1' ? <Demo /> : <Kiosk locked={kiosk === '1'} />;
};

export default Home;
