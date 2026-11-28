import type { Metadata } from 'next'
import { MemePage } from '@/components/MemePage'

export const metadata: Metadata = {
  title: 'Memecoin pública',
  description: 'Página pública de memecoin VACA con compra vía Phantom.',
}

export default function MemeRoute({ params }: { params: { symbol: string } }) {
  return <MemePage symbol={params.symbol} />
}