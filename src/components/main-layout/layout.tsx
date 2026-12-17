import React, { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Header from './header'
import HeaderSkeleton from '@/components/skeletons/HeaderSkeleton'
import Footer from './footer'

export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [isHeaderLoaded, setIsHeaderLoaded] = useState(false)
  const pathname = usePathname()
  const normalizedPathname = pathname?.replace(/\/+$/, '') || '/'
  const isHomePage =
    normalizedPathname === '/' || normalizedPathname === '/wholesale/home'
  const isClearBalancePage = normalizedPathname === '/clear-balance-page'
  const contentOffset = isHomePage
    ? 'pt-[200px] md:pt-[160px]'
    : isClearBalancePage
      ? 'pt-[var(--header-h,180px)]'
      : 'pt-[var(--header-h,155px)] sm:pt-[180px] md:pt-[150px]'

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsHeaderLoaded(true)
    }, 500)

    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      {isHeaderLoaded ? <Header /> : <HeaderSkeleton />}
      <main className={`flex-1 ${contentOffset}`}>{children}</main>
      <Footer />
    </div>
  )
}