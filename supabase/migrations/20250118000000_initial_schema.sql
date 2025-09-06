/*
# CashView Database Schema Setup
Creates the complete database structure for the CashView Watch & Earn app including user management, rewards tracking, transactions, and notifications.

## Query Description:
This migration establishes the foundational database structure for a rewards-based advertising app. It creates tables for user profiles, reward tracking, transaction management, and notifications. All tables include proper RLS policies for security and data privacy. No existing data will be affected as this is the initial schema setup.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true

## Structure Details:
- profiles: User profile data linked to auth.users
- rewards_history: Tracks all ad watching and point earning activities
- transactions: Manages withdrawal requests and payment processing
- notifications: Stores user notifications and offers

## Security Implications:
- RLS Status: Enabled on all public tables
- Policy Changes: Yes - Creates user-specific access policies
- Auth Requirements: All tables reference auth.users for security

## Performance Impact:
- Indexes: Added on foreign keys and frequently queried columns
- Triggers: Added for automatic profile creation
- Estimated Impact: Minimal performance impact, optimized for mobile app usage
*/

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    points INTEGER DEFAULT 0,
    level TEXT DEFAULT 'Bronze' CHECK (level IN ('Bronze', 'Silver', 'Gold', 'Platinum')),
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
    referral_code TEXT UNIQUE,
    referred_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create rewards_history table
CREATE TABLE public.rewards_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    ad_type TEXT NOT NULL,
    ad_network TEXT DEFAULT 'AdMob',
    points_earned INTEGER NOT NULL,
    bonus_multiplier DECIMAL(3,2) DEFAULT 1.0,
    date_earned TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create transactions table
CREATE TABLE public.transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    points_used INTEGER NOT NULL,
    method TEXT NOT NULL CHECK (method IN ('UPI', 'PayPal')),
    account_details TEXT NOT NULL, -- UPI ID or PayPal email
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'processed')),
    admin_notes TEXT,
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create notifications table
CREATE TABLE public.notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'general' CHECK (type IN ('general', 'bonus', 'payment', 'referral', 'system')),
    icon TEXT DEFAULT 'bell',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create daily_bonuses table
CREATE TABLE public.daily_bonuses (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    bonus_date DATE DEFAULT CURRENT_DATE,
    points_earned INTEGER NOT NULL,
    streak_day INTEGER DEFAULT 1,
    claimed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, bonus_date)
);

-- Create indexes for better performance
CREATE INDEX idx_profiles_referral_code ON public.profiles(referral_code);
CREATE INDEX idx_rewards_history_user_date ON public.rewards_history(user_id, date_earned);
CREATE INDEX idx_transactions_user_status ON public.transactions(user_id, status);
CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX idx_daily_bonuses_user_date ON public.daily_bonuses(user_id, bonus_date);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rewards_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_bonuses ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- Create RLS policies for rewards_history
CREATE POLICY "Users can view own rewards history" ON public.rewards_history
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own rewards history" ON public.rewards_history
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for transactions
CREATE POLICY "Users can view own transactions" ON public.transactions
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own transactions" ON public.transactions
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create RLS policies for notifications
CREATE POLICY "Users can view own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can update own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Create RLS policies for daily_bonuses
CREATE POLICY "Users can view own daily bonuses" ON public.daily_bonuses
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own daily bonuses" ON public.daily_bonuses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Function to generate unique referral code
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TEXT AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    result TEXT := '';
    i INTEGER;
BEGIN
    FOR i IN 1..8 LOOP
        result := result || substr(chars, floor(random() * length(chars) + 1)::INTEGER, 1);
    END LOOP;
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically create profile after user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, name, email, phone, referral_code)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', 'User'),
        NEW.email,
        NEW.phone,
        generate_referral_code()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile automatically
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update user level based on points
CREATE OR REPLACE FUNCTION update_user_level()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.profiles 
    SET level = CASE
        WHEN NEW.points >= 10000 THEN 'Platinum'
        WHEN NEW.points >= 5000 THEN 'Gold'
        WHEN NEW.points >= 1000 THEN 'Silver'
        ELSE 'Bronze'
    END,
    updated_at = NOW()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update level when points change
CREATE TRIGGER on_points_update
    AFTER UPDATE OF points ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION update_user_level();
