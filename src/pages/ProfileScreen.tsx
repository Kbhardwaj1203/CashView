import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Edit3, Bell, HelpCircle, FileText, LogOut, Settings, Trophy, Coins, Share2, Copy } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../hooks/useData'
import { useToast } from '../hooks/useToast'
import AppLayout from '../components/Layout/AppLayout'
import { signOut, updateUserProfile } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'

const ProfileScreen: React.FC = () => {
  const { profile, user, refreshProfile } = useAuth()
  const { stats } = useData()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const [isEditing, setIsEditing] = useState(false)
  const [editedProfile, setEditedProfile] = useState({
    name: profile?.name || '',
    phone: profile?.phone || ''
  })

  const handleSignOut = async () => {
    try {
      await signOut()
      addToast("You've been signed out.", 'info')
      navigate('/login')
    } catch (error: any) {
      addToast(error.message, 'error')
    }
  }

  const handleUpdateProfile = async () => {
    if (!profile) return
    
    try {
      await updateUserProfile(profile.id, { name: editedProfile.name, phone: editedProfile.phone })
      await refreshProfile()
      setIsEditing(false)
      addToast('Profile updated successfully!', 'success')
    } catch (error: any) {
      addToast(error.message, 'error')
    }
  }

  const handleShare = (isCopy: boolean = false) => {
    const referralCode = profile?.referral_code;
    if (!referralCode) {
      addToast('Referral code not available.', 'error');
      return;
    }
    const shareText = `Join me on CashView and earn real money! Use my referral code: ${referralCode}`;
    const shareUrl = window.location.origin;

    if (isCopy || !navigator.share) {
      navigator.clipboard.writeText(referralCode)
        .then(() => addToast('Referral code copied to clipboard!', 'success'))
        .catch(() => addToast('Failed to copy code.', 'error'));
    } else {
      navigator.share({
        title: 'Join CashView!',
        text: shareText,
        url: shareUrl,
      }).catch(() => {}); // Ignore errors if user cancels share
    }
  };

  const handleMenuItemClick = (label: string) => {
    if (label === 'Refer Friends') {
      handleShare();
    } else {
      addToast(`${label} feature is coming soon!`, 'info');
    }
  };

  const getLevelInfo = (level: string) => {
    switch (level) {
      case 'Bronze': return { icon: '🥉', next: 'Silver (1000 pts)' }
      case 'Silver': return { icon: '🥈', next: 'Gold (5000 pts)' }
      case 'Gold': return { icon: '🥇', next: 'Platinum (10000 pts)' }
      case 'Platinum': return { icon: '💎', next: 'Max Level' }
      default: return { icon: '🥉', next: 'Silver (1000 pts)' }
    }
  }

  const levelInfo = getLevelInfo(profile?.level || 'Bronze')

  const menuItems = [
    { icon: Bell, label: 'Notifications', description: 'Manage notification preferences' },
    { icon: Share2, label: 'Refer Friends', description: 'Invite friends and earn bonus points' },
    { icon: HelpCircle, label: 'FAQ & Support', description: 'Get help and find answers' },
    { icon: FileText, label: 'Terms & Conditions', description: 'Read our terms and privacy policy' },
    { icon: Settings, label: 'App Settings', description: 'Customize your app experience' }
  ]

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        {/* Profile Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <User className="text-white" size={28} />
            </div>
            <div className="flex-1">
              {isEditing ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={editedProfile.name}
                    onChange={(e) => setEditedProfile({...editedProfile, name: e.target.value})}
                    className="bg-white/20 text-white placeholder-white/70 border border-white/30 rounded-lg px-3 py-2 w-full"
                    placeholder="Full Name"
                  />
                  <input
                    type="tel"
                    value={editedProfile.phone}
                    onChange={(e) => setEditedProfile({...editedProfile, phone: e.target.value})}
                    className="bg-white/20 text-white placeholder-white/70 border border-white/30 rounded-lg px-3 py-2 w-full"
                    placeholder="Phone Number"
                  />
                </div>
              ) : (
                <div>
                  <h2 className="text-2xl font-bold">{profile?.name || 'User'}</h2>
                  <p className="opacity-90">{user?.email}</p>
                  {profile?.phone && <p className="opacity-90">{profile.phone}</p>}
                </div>
              )}
            </div>
            <button
              onClick={isEditing ? handleUpdateProfile : () => setIsEditing(true)}
              className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
            >
              {isEditing ? <CheckCircle size={20} /> : <Edit3 size={20} />}
            </button>
          </div>

          {/* Points and Level */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/20 rounded-xl p-4 text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <Coins className="text-yellow-300" size={24} />
                <span className="text-2xl font-bold">{profile?.points || 0}</span>
              </div>
              <p className="text-sm opacity-90">Total Points</p>
            </div>
            
            <div className="bg-white/20 rounded-xl p-4 text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <span className="text-2xl">{levelInfo.icon}</span>
                <span className="text-xl font-bold">{profile?.level || 'Bronze'}</span>
              </div>
              <p className="text-xs opacity-90">Next: {levelInfo.next}</p>
            </div>
          </div>
        </motion.div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-4">
          <motion.div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 text-center">
            <div className="p-2 bg-blue-100 rounded-lg w-fit mx-auto mb-2">
              <Trophy className="text-blue-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{stats?.ads_watched_count || 0}</p>
            <p className="text-sm text-gray-600">Ads Watched</p>
          </motion.div>

          <motion.div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 text-center">
            <div className="p-2 bg-green-100 rounded-lg w-fit mx-auto mb-2">
              <Coins className="text-green-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{stats?.successful_withdrawals_count || 0}</p>
            <p className="text-sm text-gray-600">Withdrawals</p>
          </motion.div>

          <motion.div className="bg-white rounded-xl p-4 shadow-md border border-gray-100 text-center">
            <div className="p-2 bg-purple-100 rounded-lg w-fit mx-auto mb-2">
              <Share2 className="text-purple-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{stats?.referrals_count || 0}</p>
            <p className="text-sm text-gray-600">Referrals</p>
          </motion.div>
        </div>

        {/* Referral Section */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-green-500 to-blue-600 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-bold">Refer & Earn</h3>
              <p className="opacity-90">Share your code and get 200 points per friend!</p>
            </div>
            <Share2 size={24} />
          </div>
          
          <div className="bg-white/20 rounded-lg p-3 mb-4 flex items-center justify-between">
            <p className="text-center font-mono text-lg font-bold">
              {profile?.referral_code || 'CASH1234'}
            </p>
            <button onClick={() => handleShare(true)} className="p-2 rounded-lg hover:bg-white/30">
              <Copy size={18} />
            </button>
          </div>
          
          <motion.button
            onClick={() => handleShare()}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-white/20 text-white py-3 rounded-lg font-semibold hover:bg-white/30 transition-colors"
          >
            Share Referral Code
          </motion.button>
        </motion.div>

        {/* Menu Items */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-gray-800">Settings & Support</h3>
          
          {menuItems.map((item, index) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => handleMenuItemClick(item.label)}
              className="bg-white rounded-xl p-4 shadow-md border border-gray-100 hover:shadow-lg transition-all cursor-pointer"
            >
              <div className="flex items-center space-x-4">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <item.icon className="text-gray-600" size={20} />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-gray-800">{item.label}</h4>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Logout Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSignOut}
          className="w-full bg-red-500 text-white py-4 rounded-xl font-semibold flex items-center justify-center space-x-2 hover:bg-red-600 transition-colors"
        >
          <LogOut size={20} />
          <span>Sign Out</span>
        </motion.button>

        {/* App Info */}
        <div className="text-center text-gray-500 text-sm">
          <p>CashView v1.0.0</p>
          <p>Made with ❤️ for earning enthusiasts</p>
        </div>
      </div>
    </AppLayout>
  )
}

export default ProfileScreen
