import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Passport Photo Editor',
  description: 'Create perfect passport photos with cropping, rotation, and A4 print layout',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
