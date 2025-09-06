import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { DataProvider } from './contexts/DataContext'
import { ToastProvider } from './contexts/ToastContext'
import LoginScreen from './pages/LoginScreen'
import HomeScreen from './pages/HomeScreen'
import RewardDashboard from './pages/RewardDashboard'
import RedeemScreen from './pages/RedeemScreen'
import NotificationsScreen from './pages/NotificationsScreen'
import ProfileScreen from './pages/ProfileScreen'

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 shadow-2xl text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-2xl font-bold">$</span>
          </div>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading CashView...</p>
        </div>
      </div>
    )
  }

  return user ? <>{children}</> : <Navigate to="/login" />
}

const AppRoutes: React.FC = () => {
  const { user } = useAuth()

  return (
    <DataProvider>
      <Routes>
        <Route 
          path="/login" 
          element={user ? <Navigate to="/home" /> : <LoginScreen />} 
        />
        <Route 
          path="/home" 
          element={<ProtectedRoute><HomeScreen /></ProtectedRoute>} 
        />
        <Route 
          path="/rewards" 
          element={<ProtectedRoute><RewardDashboard /></ProtectedRoute>} 
        />
        <Route 
          path="/redeem" 
          element={<ProtectedRoute><RedeemScreen /></ProtectedRoute>} 
        />
        <Route 
          path="/notifications" 
          element={<ProtectedRoute><NotificationsScreen /></ProtectedRoute>} 
        />
        <Route 
          path="/profile" 
          element={<ProtectedRoute><ProfileScreen /></ProtectedRoute>} 
        />
        <Route path="/" element={<Navigate to="/home" />} />
      </Routes>
    </DataProvider>
  )
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <AppRoutes />
        </Router>
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
