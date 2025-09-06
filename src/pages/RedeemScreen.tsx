import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { DollarSign, CreditCard, Smartphone, Clock, CheckCircle, XCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../hooks/useToast'
import AppLayout from '../components/Layout/AppLayout'
import { requestWithdrawal, getTransactions } from '../lib/supabase'

interface Transaction {
  id: string
  amount: number
  points_used: number
  method: string
  account_details: string
  status: string
  requested_at: string
}

const RedeemScreen: React.FC = () => {
  const { profile, refreshProfile } = useAuth()
  const { addToast } = useToast()
  const [selectedMethod, setSelectedMethod] = useState<'UPI' | 'PayPal'>('UPI')
  const [amount, setAmount] = useState('')
  const [accountDetails, setAccountDetails] = useState('')
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(false)

  const POINTS_TO_RUPEE = 100 // 100 points = ₹1
  const MIN_WITHDRAWAL = selectedMethod === 'UPI' ? 100 : 2 // ₹100 or $2

  useEffect(() => {
    fetchTransactions()
  }, [profile])

  const fetchTransactions = async () => {
    if (!profile) return
    
    const { data, error } = await getTransactions(profile.id)
    if (data && !error) {
      setTransactions(data)
    }
  }

  const calculatePoints = (amountValue: number) => {
    return selectedMethod === 'UPI' 
      ? amountValue * POINTS_TO_RUPEE 
      : amountValue * POINTS_TO_RUPEE * 83 // Assuming 1 USD = 83 INR
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return

    const amountValue = parseFloat(amount)
    const pointsRequired = calculatePoints(amountValue)

    if (amountValue < MIN_WITHDRAWAL) {
      addToast(`Minimum withdrawal is ${selectedMethod === 'UPI' ? '₹' : '$'}${MIN_WITHDRAWAL}`, 'warning')
      return
    }

    if (pointsRequired > profile.points) {
      addToast('Insufficient points for this withdrawal', 'error')
      return
    }

    if (!accountDetails.trim()) {
      addToast('Please enter your account details', 'warning')
      return
    }

    if (!window.confirm(`Confirm withdrawal of ${selectedMethod === 'UPI' ? '₹' : '$'}${amountValue} for ${pointsRequired} points?`)) {
      return
    }

    setLoading(true)

    try {
      const { error, data } = await requestWithdrawal(
        profile.id,
        amountValue,
        pointsRequired,
        selectedMethod,
        accountDetails
      )

      if (error) throw error
      if (data && data.status === 'error') throw new Error(data.message)

      await refreshProfile()
      await fetchTransactions()
      
      setAmount('')
      setAccountDetails('')
      addToast('Withdrawal request submitted successfully!', 'success')
    } catch (error: any) {
      addToast(error.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
      case 'processed':
        return <CheckCircle className="text-green-500" size={20} />
      case 'rejected':
        return <XCircle className="text-red-500" size={20} />
      default:
        return <Clock className="text-yellow-500" size={20} />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
      case 'processed':
        return 'text-green-600 bg-green-100'
      case 'rejected':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-yellow-600 bg-yellow-100'
    }
  }

  return (
    <AppLayout>
      <div className="p-4 space-y-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <DollarSign className="text-white" size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-800">Cash Out</h1>
          <p className="text-gray-600">Convert your points to real money</p>
        </motion.div>

        {/* Points Balance */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl p-6 text-white text-center"
        >
          <h3 className="text-lg font-semibold mb-2">Available Points</h3>
          <p className="text-4xl font-bold">{profile?.points || 0}</p>
          <p className="opacity-90 mt-2">
            ≈ {selectedMethod === 'UPI' ? '₹' : '$'}
            {((profile?.points || 0) / (selectedMethod === 'UPI' ? POINTS_TO_RUPEE : POINTS_TO_RUPEE * 83)).toFixed(2)}
          </p>
        </motion.div>

        {/* Withdrawal Form */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
        >
          <h3 className="text-xl font-bold text-gray-800 mb-6">Withdraw Funds</h3>
          
          {/* Payment Method Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">Payment Method</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setSelectedMethod('UPI')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  selectedMethod === 'UPI'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Smartphone className={`mx-auto mb-2 ${selectedMethod === 'UPI' ? 'text-blue-600' : 'text-gray-400'}`} size={24} />
                <p className={`font-semibold ${selectedMethod === 'UPI' ? 'text-blue-600' : 'text-gray-600'}`}>UPI</p>
                <p className="text-xs text-gray-500">India Only</p>
              </button>
              
              <button
                onClick={() => setSelectedMethod('PayPal')}
                className={`p-4 rounded-xl border-2 transition-all ${
                  selectedMethod === 'PayPal'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <CreditCard className={`mx-auto mb-2 ${selectedMethod === 'PayPal' ? 'text-blue-600' : 'text-gray-400'}`} size={24} />
                <p className={`font-semibold ${selectedMethod === 'PayPal' ? 'text-blue-600' : 'text-gray-600'}`}>PayPal</p>
                <p className="text-xs text-gray-500">Global</p>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount ({selectedMethod === 'UPI' ? '₹' : '$'})
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={MIN_WITHDRAWAL}
                step="0.01"
                placeholder={`Min ${selectedMethod === 'UPI' ? '₹' : '$'}${MIN_WITHDRAWAL}`}
                className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
              {amount && (
                <p className="text-sm text-gray-600 mt-1">
                  Points required: {calculatePoints(parseFloat(amount) || 0)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {selectedMethod === 'UPI' ? 'UPI ID' : 'PayPal Email'}
              </label>
              <input
                type={selectedMethod === 'UPI' ? 'text' : 'email'}
                value={accountDetails}
                onChange={(e) => setAccountDetails(e.target.value)}
                placeholder={selectedMethod === 'UPI' ? 'yourname@upi' : 'your@email.com'}
                className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-blue-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Submit Request'}
            </motion.button>
          </form>

          <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
            <p className="text-sm text-yellow-800">
              💡 Withdrawals are processed within 24-48 hours. Minimum withdrawal: {selectedMethod === 'UPI' ? '₹' : '$'}{MIN_WITHDRAWAL}
            </p>
          </div>
        </motion.div>

        {/* Transaction History */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800">Withdrawal History</h3>
          
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <DollarSign className="mx-auto text-gray-300 mb-4" size={48} />
              <p className="text-gray-500">No withdrawals yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((transaction, index) => (
                <motion.div
                  key={transaction.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl p-4 shadow-md border border-gray-100"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(transaction.status)}
                      <div>
                        <p className="font-semibold text-gray-800">
                          {transaction.method === 'UPI' ? '₹' : '$'}{transaction.amount}
                        </p>
                        <p className="text-sm text-gray-600">
                          {new Date(transaction.requested_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(transaction.status)}`}>
                        {transaction.status.toUpperCase()}
                      </span>
                      <p className="text-xs text-gray-500 mt-1">
                        {transaction.points_used} points
                      </p>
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

export default RedeemScreen
