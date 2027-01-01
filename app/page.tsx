import { Suspense } from 'react';
import { Board } from '@/components/Board';

export default function HomePage() {
  return (
    <Suspense fallback={<div className="state">Loading the board…</div>}>
      <Board />
    </Suspense>
  );
}
