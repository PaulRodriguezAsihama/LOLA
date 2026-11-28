import type { Metadata } from 'next'
import { Baloo_2, Nunito } from 'next/font/google'
import { Providers } from '@/components/Providers'
import './globals.css'

const baloo = Baloo_2({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-baloo',
})

const nunito = Nunito({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-nunito',
})

export const metadata: Metadata = {
  title: 'CattleToken Memes',
  description: 'Launchpad de memecoins VACA en Solana, respaldadas por ganado real.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${baloo.variable} ${nunito.variable}`}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}