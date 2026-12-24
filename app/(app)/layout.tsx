import type { ReactNode } from 'react'
import { Marco } from '@/components/Marco'

export default function Disposicion({ children }: { children: ReactNode }) {
  return <Marco>{children}</Marco>
}
