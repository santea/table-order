'use client'

import { Layout } from '@/components/features/Layout'

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <Layout>{children}</Layout>
}
