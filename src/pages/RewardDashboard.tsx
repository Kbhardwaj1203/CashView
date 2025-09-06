import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Calendar, Filter, TrendingUp, Coins, Award } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import AppLayout from '../components/Layout/AppLayout'
import { getRewardsHistory } from '../lib/supabase'

interface RewardHistory {
  id: string
  ad_type: string
  points_earned: number
  date_earned: string
  ad_network: string
}

const RewardDashboard: React.FC = () => {
  const { profile } = useAuth()
  const [rewardHistory, setRewardHistory] = useState<RewardHistory[]>([])
  const [timeFilter, setTimeFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRewardsHistory()
  }, [timeFilter, profile])

  const fetchRewardsHistory = async () => {
    if (!profile) return
    
    setLoading(true)
    const { data, error } = await getRewardsHistory(
      profile.id, 
      timeFilter === 'all' ? undefined : timeFilter
    )
    
    if (data && !error) {
      setRewardHistory(data)
    }
    setLoading(false)
  }

  const getTotalPoints = () => {
    return rewardHistory.reduce((sum, reward) => sum + reward.points_earned, 0)
  }

  const getLevelProgress = () => {
    const points = profile?.points || 0
    const levels = [
      { name: 'Bronze', min: 0, max: 999, color: 'orange' },
      { name: 'Silver', min: 1000, max: 4999, color: 'gray' },
      { name: 'Gold', min: 5000, max: 9999, color: 'yellow' },
      { name: 'Platinum', min: 10000, max: Infinity, color: 'purple' }
    ]
    
    const currentLevel = levels.find(level => points >= level.min && points <= level.max)
    const nextLevel = levels.find(level => level.min > points)
    
    if (!currentLevel || !nextLevel) return null
    
    const progress = ((points - currentLevel.min) / (nextLevel.min - currentLevel.min)) * 100
    
    return {
      current: currentLevel,
      next: nextLevel,
      progress: Math.min(progress, 100),
      pointsToNext: nextLevel.min - points
    }
  }

  const levelProgress = getLevelProgress()

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const filterOptions = [
    { value: 'all', label: 'All Time' },
    { value: 'day', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' }
  ]

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trophy className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Reward Dashboard</h1>
          <p className="text-gray-600">Track your earnings and progress</p>
        </motion.div>

        {/* Total Points Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 text-white"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="opacity-90">Total Balance</p>
              <div className="flex items-center space-x-2">
                <Coins size={32} className="text-yellow-300" />
                <span className="text-4xl font-bold">{profile?.points || 0}</span>
              </div>
            </div>
            <div className="text-right">
              <p className="opacity-90">Current Level</p>
              <p className="text-2xl font-bold">{profile?.level || 'Bronze'}</p>
            </div>
          </div>

          {/* Level Progress */}
          {levelProgress && levelProgress.next.name !== 'Platinum' && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress to {levelProgress.next.name}</span>
                <span>{levelProgress.pointsToNext} points to go</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2">
                <div 
                  className="bg-yellow-300 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${levelProgress.progress}%` }}
                />
              </div>
            </div>
          )}
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-4 shadow-md border border-gray-100 text-center"
          >
            <div className="p-2 bg-green-100 rounded-lg w-fit mx-auto mb-2">
              <TrendingUp className="text-green-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{getTotalPoints()}</p>
            <p className="text-sm text-gray-600">Period Earned</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            delay={0.1}
            className="bg-white rounded-xl p-4 shadow-md border border-gray-100 text-center"
          >
            <div className="p-2 bg-blue-100 rounded-lg w-fit mx-auto mb-2">
              <Award className="text-blue-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-800">{rewardHistory.length}</p>
            <p className="text-sm text-gray-600">Ads Watched</p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            delay={0.2}
            className="bg-white rounded-xl p-4 shadow-md border border-gray-100 text-center"
          >
            <div className="p-2 bg-purple-100 rounded-lg w-fit mx-auto mb-2">
              <Calendar className="text-purple-600" size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-800">
              {rewardHistory.length > 0 ? Math.ceil(getTotalPoints() / rewardHistory.length) : 0}
            </p>
            <p className="text-sm text-gray-600">Avg/Ad</p>
          </motion.div>
        </div>

        {/* Filter Section */}
        <div className="flex items-center space-x-2">
          <Filter size={16} className="text-gray-600" />
          <span className="text-sm font-medium text-gray-700">Filter:</span>
          <div className="flex space-x-1">
            {filterOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setTimeFilter(option.value)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  timeFilter === option.value
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Rewards History */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-gray-800">Recent Activity</h3>
          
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
          ) : rewardHistory.length === 0 ? (
            <div className="text-center py-8">
              <Trophy className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500">No rewards yet. Start watching ads to earn!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rewardHistory.map((reward, index) => (
                <motion.div
                  key={reward.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl p-4 shadow-md border border-gray-100"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Coins className="text-green-600" size={20} />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{reward.ad_type}</p>
                        <p className="text-sm text-gray-600">{formatDate(reward.date_earned)}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">+{reward.points_earned}</p>
                      <p className="text-xs text-gray-500">{reward.ad_network}</p>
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

export default RewardDashboard
