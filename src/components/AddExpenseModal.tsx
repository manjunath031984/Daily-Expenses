import React, { useState } from 'react';
import { X, Smartphone, Plus, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import { Category, ParsedUpiTransaction } from '../types';
import { api } from '../lib/api';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSuccess: () => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({ isOpen, onClose, categories, onSuccess }) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'upi'>('manual');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manual Form State
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('cat_food');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(`${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');

  // Simulator State
  const [upiRawText, setUpiRawText] = useState('Debited by Rs 850.00 to VPA swiggy@icici Ref 421839102834 on 12-Aug-2026');
  const [parsedResult, setParsedResult] = useState<ParsedUpiTransaction | null>(null);

  if (!isOpen) return null;

  const sampleUpiPresets = [
    'Debited by Rs 850.00 to VPA swiggy@icici Ref 421839102834 on 12-Aug-2026',
    'Paid Rs 450.00 to Zomato via UPI Ref No 9812739812',
    'Txn of INR 1250.00 at Amazon.in UPI Ref 1029384756',
    'Paid Rs 600.00 to HPCL PETROL PUMP via UPI'
  ];

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!merchant || !amount || parseFloat(amount) <= 0) {
      setError('Please provide a valid merchant name and positive amount');
      return;
    }

    try {
      setLoading(true);
      await api.createExpense({
        merchant,
        amount: parseFloat(amount),
        categoryId,
        date,
        time,
        paymentMethod,
        notes,
        source: 'MANUAL',
        status: 'CONFIRMED'
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save expense');
    } finally {
      setLoading(false);
    }
  };

  const handleParseUpi = async () => {
    setError(null);
    if (!upiRawText.trim()) return;

    try {
      setLoading(true);
      const res = await api.parseUpi(upiRawText);
      setParsedResult(res);
    } catch (err: any) {
      setError(err.message || 'Failed to parse UPI notification');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveParsedUpi = async () => {
    if (!parsedResult) return;
    try {
      setLoading(true);
      const res = await api.createExpense({
        merchant: parsedResult.merchant,
        amount: parsedResult.amount,
        categoryId: parsedResult.suggestedCategoryId || 'cat_other',
        date: parsedResult.date,
        time: parsedResult.time,
        upiReference: parsedResult.upiReference,
        paymentMethod: 'UPI',
        source: 'UPI_NOTIFICATION',
        status: 'CONFIRMED',
        rawNotificationText: parsedResult.rawText
      });

      if (res.isDuplicate) {
        alert('⚠️ Duplicate transaction detected! A transaction with this UPI reference/amount already exists.');
      } else {
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to record parsed expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Record Expense</h2>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-2 rounded-lg transition-all ${
              activeTab === 'manual'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Manual Entry
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upi')}
            className={`flex-1 py-2 rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
              activeTab === 'upi'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Test UPI Simulator</span>
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* MANUAL TAB FORM */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 font-medium mb-1">Merchant / Payee</label>
                <input
                  type="text"
                  placeholder="e.g. Swiggy, Zomato, Uber"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-500 font-medium mb-1">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 font-medium mb-1">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 font-medium mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="UPI">UPI Payment</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="NetBanking">NetBanking</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 font-medium mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-medium mb-1">Time</label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-500 font-medium mb-1">Notes (Optional)</label>
              <input
                type="text"
                placeholder="Dinner with team, office cab..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end space-x-2 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </form>
        )}

        {/* UPI SIMULATOR TAB */}
        {activeTab === 'upi' && (
          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-500 font-medium mb-1">
                Paste Bank SMS or UPI Payment Notification
              </label>
              <textarea
                value={upiRawText}
                onChange={(e) => setUpiRawText(e.target.value)}
                rows={3}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500"
                placeholder="e.g. Debited by Rs 250.00 to VPA..."
              />
            </div>

            {/* Quick Sample Presets */}
            <div>
              <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Try sample bank messages:</p>
              <div className="flex flex-wrap gap-1.5">
                {sampleUpiPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setUpiRawText(preset);
                      setParsedResult(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 transition-colors"
                  >
                    Preset #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleParseUpi}
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-semibold hover:bg-slate-800 flex items-center justify-center space-x-1.5"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>{loading ? 'Analyzing Notification...' : 'Analyze Notification Text'}</span>
            </button>

            {/* Parsed Result Box */}
            {parsedResult && (
              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <div className="flex items-center justify-between font-bold text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    <span>Parsed UPI Expense</span>
                  </div>
                  <span className="text-base">₹{parsedResult.amount}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                  <p><span className="text-slate-400">Merchant:</span> {parsedResult.merchant}</p>
                  <p><span className="text-slate-400">Category:</span> {parsedResult.suggestedCategoryName}</p>
                  <p><span className="text-slate-400">UPI Ref:</span> {parsedResult.upiReference || 'N/A'}</p>
                  <p><span className="text-slate-400">Duplicate Check:</span> {parsedResult.isDuplicate ? '🚨 DUPLICATE' : '✅ UNIQUE'}</p>
                </div>

                <button
                  type="button"
                  onClick={handleSaveParsedUpi}
                  disabled={loading}
                  className="w-full mt-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                >
                  Confirm & Save Expense
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
