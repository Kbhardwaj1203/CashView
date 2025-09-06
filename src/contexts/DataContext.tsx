import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

interface UserStats {
  ads_watched_count: number;
  successful_withdrawals_count: number;
  referrals_count: number;
}

interface DailyBonusStatus {
  isClaimable: boolean;
  timeToNextClaim: number; // in seconds
  streak: number;
}

interface DataContextType {
  stats: UserStats | null;
  dailyBonusStatus: DailyBonusStatus | null;
  loading: boolean;
  refreshData: () => Promise<void>;
}

export const DataContext = createContext<DataContextType>({
  stats: null,
  dailyBonusStatus: null,
  loading: true,
  refreshData: async () => {},
});

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [dailyBonusStatus, setDailyBonusStatus] = useState<DailyBonusStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshData = useCallback(async () => {
    if (!user || !profile) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Fetch user stats
      const { data: statsData, error: statsError } = await supabase.rpc('get_user_stats', { p_user_id: user.id });
      if (statsError) throw statsError;
      if (statsData && statsData.length > 0) {
        setStats(statsData[0]);
      }

      // Check daily bonus status
      const now = new Date();
      const lastClaim = profile.last_daily_bonus_claim_at ? new Date(profile.last_daily_bonus_claim_at) : null;
      let isClaimable = true;
      let timeToNextClaim = 0;

      if (lastClaim) {
        const nextClaimTime = new Date(lastClaim.getTime() + 24 * 60 * 60 * 1000);
        if (now < nextClaimTime) {
          isClaimable = false;
          timeToNextClaim = Math.round((nextClaimTime.getTime() - now.getTime()) / 1000);
        }
      }
      
      setDailyBonusStatus({
        isClaimable,
        timeToNextClaim,
        streak: profile.daily_streak || 0,
      });

    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  }, [user, profile]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  return (
    <DataContext.Provider value={{ stats, dailyBonusStatus, loading, refreshData }}>
      {children}
    </DataContext.Provider>
  );
};
