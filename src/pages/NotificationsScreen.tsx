import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Bell, Gift, DollarSign, Users, Star, CheckCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/Layout/AppLayout'
import { getNotifications, markNotificationAsRead, markAllNotificationsRead } from '../lib/supabase'
import { useToast } from '../hooks/useToast'

interface Notification {
  id: string
  title: string
  message: string
  type: string
  icon: string
  is_read: boolean
  created_at: string
}

const NotificationsScreen: React.FC = () => {
  const { profile } = useAuth()
  const { addToast } = useToast()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchNotifications()
  }, [profile])

  const fetchNotifications = async () => {
    if (!profile) return
    setLoading(true)
    const { data, error } = await getNotifications(profile.id)
    if (data && !error) {
      setNotifications(data)
    }
    setLoading(false)
  }

  const handleMarkAsRead = async (notificationId: string) => {
    await markNotificationAsRead(notificationId)
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId 
          ? { ...notif, is_read: true }
          : notif
      )
    )
  }

  const handleMarkAllRead = async () => {
    if (!profile) return;
    const { error } = await markAllNotificationsRead(profile.id);
    if (error) {
      addToast('Failed to mark all as read', 'error');
    } else {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      addToast('All notifications marked as read', 'success');
    }
  };

  const getNotificationIcon = (type: string) => {
    const iconProps = { size: 20, className: "text-white" }
    switch (type) {
      case 'bonus': return <Gift {...iconProps} />
      case 'payment': return <DollarSign {...iconProps} />
      case 'referral': return <Users {...iconProps} />
      default: return <Bell {...iconProps} />
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'bonus': return 'bg-gradient-to-r from-purple-500 to-pink-500'
      case 'payment': return 'bg-gradient-to-r from-green-500 to-blue-500'
      case 'referral': return 'bg-gradient-to-r from-blue-500 to-purple-500'
      default: return 'bg-gradient-to-r from-gray-500 to-gray-600'
    }
  }

  const formatDate = (dateString: string) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const unreadCount = notifications.filter(n => !n.is_read).length

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Bell className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
          <p className="text-gray-600">Stay updated with latest offers & rewards</p>
        </motion.div>

        {/* Active Offers */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-orange-400 to-pink-500 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold mb-1">🔥 Double Points Weekend!</h3>
              <p className="opacity-90">Earn 2x points on all ads until Sunday</p>
            </div>
            <div className="p-3 bg-white/20 rounded-full">
              <Star size={24} />
            </div>
          </div>
        </motion.div>

        {/* Notifications List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">Recent Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} className="text-blue-600 text-sm font-medium">Mark all read</button>
            )}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl p-4 shadow-md border border-gray-100">
                  <div className="animate-pulse flex space-x-4">
                    <div className="rounded-full bg-gray-200 h-10 w-10"></div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-8 bg-white rounded-xl shadow-md border border-gray-100">
              <Bell className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500">No notifications yet. Check back soon!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification, index) => (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => !notification.is_read && handleMarkAsRead(notification.id)}
                  className={`bg-white rounded-xl p-4 shadow-md border border-gray-100 cursor-pointer transition-all hover:shadow-lg ${
                    !notification.is_read ? 'border-l-4 border-l-blue-500' : ''
                  }`}
                >
                  <div className="flex items-start space-x-4">
                    <div className={`p-2 rounded-full ${getNotificationColor(notification.type)}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className={`font-semibold ${notification.is_read ? 'text-gray-600' : 'text-gray-800'}`}>
                            {notification.title}
                          </h4>
                          <p className={`text-sm mt-1 ${notification.is_read ? 'text-gray-500' : 'text-gray-600'}`}>
                            {notification.message}
                          </p>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-500">
                            {formatDate(notification.created_at)}
                          </span>
                          {notification.is_read && (
                            <CheckCircle className="text-green-500" size={16} />
                          )}
                          {!notification.is_read && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

export default NotificationsScreen
