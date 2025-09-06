import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Play, Gift, Users, Coins, TrendingUp, Star, Zap, Clock } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useData } from '../hooks/useData'
import { useToast } from '../hooks/useToast'
import AppLayout from '../components/Layout/AppLayout'
import { addRewardPoints, claimDailyBonus } from '../lib/supabase'
import { useNavigate } from 'react-router-dom'

const CountdownTimer: React.FC<{ seconds: number }> = ({ seconds }) => {
  const [timeLeft, setTimeLeft] = useState(seconds);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const intervalId = setInterval(() => {
      setTimeLeft(timeLeft - 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [timeLeft]);

  const hours = Math.floor(timeLeft / 3600);
  const minutes = Math.floor((timeLeft % 3600) / 60);
  const secs = timeLeft % 60;

  return <span>{`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`}</span>;
};

const HomeScreen: React.FC = () => {
  const { profile, refreshProfile } = useAuth()
  const { stats, dailyBonusStatus, refreshData } = useData()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const [isWatchingAd, setIsWatchingAd] = useState(false)
  const [isClaimingBonus, setIsClaimingBonus] = useState(false)

  const handleWatchAd = async () => {
    if (!profile) return
    
    setIsWatchingAd(true)
    
    // Simulate ad watching
    setTimeout(async () => {
      const points = Math.floor(Math.random() * 20) + 10 // 10-30 points
      const { error } = await addRewardPoints(profile.id, points, 'Rewarded Video')
      
      if (error) {
        addToast(`Error: ${error.message}`, 'error')
      } else {
        addToast(`🎉 Congratulations! You earned ${points} points!`, 'success')
        await refreshProfile()
        await refreshData()
      }
      setIsWatchingAd(false)
    }, 2000)
  }

  const handleClaimBonus = async () => {
    if (!profile || !dailyBonusStatus?.isClaimable) return;
    setIsClaimingBonus(true);
    try {
      const { error, data } = await claimDailyBonus(profile.id);
      if (error) throw error;
      
      addToast(data.message, 'success');
      await refreshProfile();
      await refreshData();
    } catch (err: any) {
      addToast(err.message || 'Failed to claim bonus', 'error');
    } finally {
      setIsClaimingBonus(false);
    }
  };

  const getLevelInfo = (level: string) => {
    switch (level) {
      case 'Bronze': return { color: 'text-orange-600', bg: 'bg-orange-100', icon: '🥉' }
      case 'Silver': return { color: 'text-gray-600', bg: 'bg-gray-100', icon: '🥈' }
      case 'Gold': return { color: 'text-yellow-600', bg: 'bg-yellow-100', icon: '🥇' }
      case 'Platinum': return { color: 'text-purple-600', bg: 'bg-purple-100', icon: '💎' }
      default: return { color: 'text-orange-600', bg: 'bg-orange-100', icon: '🥉' }
    }
  }

  const levelInfo = getLevelInfo(profile?.level || 'Bronze')

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        {/* Header with Points */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 text-white"
        >
          <div className="flex justify-between items-center mb-4">
            <div>
              <h1 className="text-2xl font-bold">Welcome back!</h1>
              <p className="opacity-90">{profile?.name || 'User'}</p>
            </div>
            <div className={`p-3 ${levelInfo.bg} rounded-full`}>
              <span className="text-2xl">{levelInfo.icon}</span>
            </div>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <Coins className="text-yellow-300" size={24} />
                <span className="text-3xl font-bold">{profile?.points || 0}</span>
              </div>
              <p className="text-sm opacity-90">Total Points</p>
            </div>
            <div className="text-right">
              <p className={`font-semibold ${levelInfo.color} bg-white/20 px-3 py-1 rounded-full`}>
                {profile?.level || 'Bronze'} Level
              </p>
            </div>
          </div>
        </motion.div>

        {/* Watch & Earn Section */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <div className="text-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Play className="text-white" size={32} />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Watch & Earn</h2>
            <p className="text-gray-600">Watch a short video and earn 10-30 points instantly!</p>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleWatchAd}
            disabled={isWatchingAd}
            className="w-full bg-gradient-to-r from-green-500 to-blue-600 text-white py-4 rounded-xl font-bold text-lg disabled:opacity-50 flex items-center justify-center space-x-2"
          >
            {isWatchingAd ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>Watching Ad...</span>
              </>
            ) : (
              <>
                <Play size={24} />
                <span>Start Watching</span>
              </>
            )}
          </motion.button>
        </motion.div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl p-4 shadow-md border border-gray-100"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <TrendingUp className="text-orange-600" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{dailyBonusStatus?.streak || 0}</p>
                <p className="text-sm text-gray-600">Day Streak</p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl p-4 shadow-md border border-gray-100"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <Star className="text-green-600" size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{stats?.ads_watched_count || 0}</p>
                <p className="text-sm text-gray-600">Ads Watched</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Features Grid */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">Quick Actions</h3>
          
          <div className="grid grid-cols-2 gap-4">
            <motion.button
              onClick={handleClaimBonus}
              disabled={!dailyBonusStatus?.isClaimable || isClaimingBonus}
              whileHover={{ scale: 1.02 }}
              className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl p-4 text-white text-left disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Gift className="mb-2" size={24} />
              <h4 className="font-semibold">Daily Bonus</h4>
              {dailyBonusStatus?.isClaimable ? (
                 <p className="text-sm opacity-90">Claim free points!</p>
              ) : (
                <p className="text-sm opacity-90 flex items-center space-x-1">
                  <Clock size={14} />
                  <CountdownTimer seconds={dailyBonusStatus?.timeToNextClaim || 0} />
                </p>
              )}
            </motion.button>

            <motion.button
              onClick={() => navigate('/profile')}
              whileHover={{ scale: 1.02 }}
              className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl p-4 text-white text-left"
            >
              <Users className="mb-2" size={24} />
              <h4 className="font-semibold">Refer Friends</h4>
              <p className="text-sm opacity-90">Earn bonus points!</p>
            </motion.button>
          </div>
        </div>

        {/* Daily Bonus Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold mb-1">Keep the Streak!</h3>
              <p className="opacity-90">Come back tomorrow for +{50 + (dailyBonusStatus?.streak || 0) * 10} points!</p>
            </div>
            <div className="p-3 bg-white/20 rounded-full">
              <Zap size={24} />
            </div>
          </div>
        </motion.div>
      </div>
    </AppLayout>
  )
}

export default HomeScreen
