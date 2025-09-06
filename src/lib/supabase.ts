import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Auth helpers
export const signUp = async (email: string, password: string, name: string) => {
  return await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
      emailRedirectTo: `${window.location.origin}/`
    }
  })
}

export const signIn = async (email: string, password: string) => {
  return await supabase.auth.signInWithPassword({ email, password })
}

export const signInWithGoogle = async () => {
  return await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/`
    }
  })
}

export const signOut = async () => {
  return await supabase.auth.signOut()
}

export const resetPassword = async (email: string) => {
  return await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`
  })
}

// Database helpers
export const getUserProfile = async (userId: string) => {
  return await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()
}

export const updateUserProfile = async (userId: string, updates: any) => {
  return await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
}

export const getRewardsHistory = async (userId: string, timeFilter?: string) => {
  let query = supabase
    .from('rewards_history')
    .select('*')
    .eq('user_id', userId)
    .order('date_earned', { ascending: false })

  if (timeFilter) {
    const now = new Date()
    let startDate: Date

    switch (timeFilter) {
      case 'day':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        break
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        break
      default:
        startDate = new Date(0)
    }

    query = query.gte('date_earned', startDate.toISOString())
  }

  return await query
}

export const addRewardPoints = async (userId: string, points: number, adType: string) => {
  const { error: historyError } = await supabase
    .from('rewards_history')
    .insert({
      user_id: userId,
      ad_type: adType,
      points_earned: points,
      ad_network: 'AdMob'
    })

  if (historyError) return { error: historyError }

  const { error: updateError } = await supabase.rpc('increment_user_points', {
    user_id_param: userId,
    points_to_add: points
  })

  return { error: updateError }
}

export const getTransactions = async (userId: string) => {
  return await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('requested_at', { ascending: false })
}

export const getNotifications = async (userId: string) => {
  return await supabase
    .from('notifications')
    .select('*')
    .or(`user_id.eq.${userId},user_id.is.null`)
    .order('created_at', { ascending: false })
}

export const markAllNotificationsRead = async (userId: string) => {
    return await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);
}

export const markNotificationAsRead = async (notificationId: string) => {
  return await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
}

// RPC calls
export const getUserStats = async (userId: string) => {
    return await supabase.rpc('get_user_stats', { p_user_id: userId });
}

export const requestWithdrawal = async (
  userId: string,
  amount: number,
  pointsUsed: number,
  method: string,
  accountDetails: string
) => {
    return await supabase.rpc('request_withdrawal', {
        p_user_id: userId,
        p_amount: amount,
        p_points_used: pointsUsed,
        p_method: method,
        p_account_details: accountDetails
    });
}

export const claimDailyBonus = async (userId: string) => {
    return await supabase.rpc('claim_daily_bonus', { p_user_id: userId });
}
