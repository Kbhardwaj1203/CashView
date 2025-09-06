import React from 'react'
import BottomNavigation from './BottomNavigation'

interface AppLayoutProps {
  children: React.ReactNode
  showBottomNav?: boolean
}

const AppLayout: React.FC<AppLayoutProps> = ({ children, showBottomNav = true }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-md mx-auto bg-white min-h-screen relative">
        <main className={`${showBottomNav ? 'pb-20' : ''}`}>
          {children}
        </main>
        {showBottomNav && <BottomNavigation />}
      </div>
    </div>
  )
}

export default AppLayout
