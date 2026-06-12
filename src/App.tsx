import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Award, Cpu, RefreshCw, KeyRound, ArrowRightLeft, ShieldCheck, 
  BookOpen, HelpCircle, GraduationCap, ChevronDown, Flame, DollarSign, Wallet
} from 'lucide-react';
import { SystemState, Member, RewardItem, BehaviorRule, Transaction } from './types';
import AdminPanel from './components/AdminPanel';
import MemberProfile from './components/MemberProfile';

export default function App() {
  const [state, setState] = useState<SystemState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedRole, setSelectedRole] = useState<'student' | 'chairman'>('student');
  const [showRulesMap, setShowRulesMap] = useState(false);

  // Load baseline system state from API
  const fetchState = async () => {
    try {
      setErrorMsg('');
      const response = await fetch('/api/system/state');
      if (!response.ok) throw new Error('Failed to retrieve S-System registry matrix.');
      const data = await response.json();
      
      const local = localStorage.getItem('s_system_state');
      if (local) {
        const parsedLocal = JSON.parse(local);
        // Sync local state to server to keep ephemeral container populated
        await fetch('/api/system/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: local
        });
        setState(parsedLocal);
      } else {
        setState(data);
        localStorage.setItem('s_system_state', JSON.stringify(data));
      }
    } catch (err: any) {
      console.error(err);
      const local = localStorage.getItem('s_system_state');
      if (local) {
        setState(JSON.parse(local));
      } else {
        setErrorMsg(err.message || 'Error pulling database.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
    // Auto-pull changes every 10 seconds to keep devices in sync!
    const timer = setInterval(fetchState, 10000);
    return () => clearInterval(timer);
  }, []);

  // Update local storage watch whenever state changes
  useEffect(() => {
    if (state) {
      localStorage.setItem('s_system_state', JSON.stringify(state));
    }
  }, [state]);

  // API Call bindings
  const handleGrantPoints = async (memberId: string, amount: number, type: 'earn' | 'penalty', description: string) => {
    try {
      const response = await fetch('/api/member/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId, amount, type, description })
      });
      if (!response.ok) throw new Error('Adjust S-System points matrix fail.');
      const data = await response.json();
      setState(data.state);
    } catch (err: any) {
      alert(err.message || 'Error occurred publishing points update.');
    }
  };

  const handleProcessApproval = async (transactionId: string, action: 'approve' | 'reject') => {
    try {
      const response = await fetch('/api/chairman/process_transaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, action })
      });
      if (!response.ok) throw new Error('Administrative approval state mutation fail.');
      const data = await response.json();
      setState(data);
    } catch (err: any) {
      alert(err.message || 'Error processing transaction.');
    }
  };

  const handleManageMembers = async (action: 'add' | 'edit' | 'delete', member: any) => {
    try {
      const response = await fetch('/api/member/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, member })
      });
      if (!response.ok) throw new Error('Database member write de-authorized.');
      const data = await response.json();
      setState(data);
    } catch (err: any) {
      alert(err.message || 'Operation failed.');
    }
  };

  const handleManageRewards = async (action: 'add' | 'delete', reward: any) => {
    try {
      const response = await fetch('/api/admin/rewards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reward })
      });
      if (!response.ok) throw new Error('Store modification failed.');
      const data = await response.json();
      setState(data);
    } catch (err: any) {
      alert(err.message || 'Store write failed.');
    }
  };

  const handleManageRules = async (action: 'add' | 'delete', rule: any) => {
    try {
      const response = await fetch('/api/admin/rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, rule })
      });
      if (!response.ok) throw new Error('Rules directive write failed.');
      const data = await response.json();
      setState(data);
    } catch (err: any) {
      alert(err.message || 'Rules modification failed.');
    }
  };

  const handleResetSystem = async () => {
    try {
      const response = await fetch('/api/system/reset', { method: 'POST' });
      if (!response.ok) throw new Error('Matrix wipe command abort.');
      const data = await response.json();
      localStorage.removeItem('s_system_state'); // Clear local storage too!
      setState(data.state);
      alert('S-System reset database complete.');
    } catch (err: any) {
      alert(err.message || 'Hard Reset aborted.');
    }
  };

  const handleTransferPoints = async (fromId: string, toId: string, amount: number, description: string, pin: string) => {
    const response = await fetch('/api/member/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromId, toId, amount, description, pin })
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Direct point transfer rejected.');
    }
    const data = await response.json();
    setState(data.state);
  };

  const handleBuyReward = async (memberId: string, rewardId: string, pin: string) => {
    const response = await fetch('/api/member/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId, rewardId, pin })
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Redeem item de-authorized.');
    }
    const data = await response.json();
    setState(data.state);
  };

  // Pre-calculate overview numbers
  const totalSPInCirculation = state?.members.reduce((sum, m) => sum + m.points, 0) || 0;
  const enrolledCount = state?.members.filter(m => m.role !== 'chairman').length || 0;
  const highestPoints = state?.members.filter(m => m.role !== 'chairman')
    .reduce((max, m) => m.points > max ? m.points : max, 0) || 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080B14] flex flex-col items-center justify-center font-mono text-cyan-400 p-6 space-y-4">
        <div className="w-16 h-16 rounded-full border-4 border-cyan-555 border-t-transparent animate-spin"></div>
        <h2 className="text-sm tracking-widest uppercase animate-pulse">Initializing S-System Mainframe Module...</h2>
        <p className="text-xs text-slate-550 uppercase">Securing secure baseline databases</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 font-sans antialiased py-8 px-4 sm:px-6 lg:px-8 selection:bg-blue-600 selection:text-white pb-16">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* UPPER ANIME BRAND S-SYSTEM HEADER */}
        <div className="bg-[#0f1115] border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
          {/* S-System visual crest background watermarks */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-blue-600/5 rounded-full blur-3xl -z-10"></div>
          
          <div className="flex items-center gap-4 text-left">
            <div className="w-16 h-16 bg-gradient-to-br from-slate-900 to-[#161a1f] border-2 border-blue-500 flex flex-col items-center justify-center rounded-lg relative shadow-[0_0_15px_rgba(37,99,235,0.15)] overflow-hidden">
              <GraduationCap className="w-8 h-8 text-blue-500" />
              <span className="text-[9px] font-mono font-extrabold text-blue-400 uppercase select-none tracking-tighter mt-0.5">ANHS</span>
              <div className="absolute inset-0 bg-blue-500/5 pointer-events-none"></div>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight uppercase flex flex-col sm:flex-row sm:items-center gap-1.5 leading-none">
                Advanced S-System
                <span className="text-xs font-mono font-semibold text-blue-400 tracking-wider bg-blue-950/40 px-2.5 py-1 rounded border border-blue-500/20 uppercase w-fit align-middle">FAMILY CURRENCY</span>
              </h1>
              <p className="text-xs text-slate-400 font-sans mt-1">
                Objective behavioral metrics evaluation registry & QR scanner transfer pipeline. Inspired by the Classroom of the Elite school system.
              </p>
            </div>
          </div>

          {/* Active stats overview row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:min-w-[400px]">
            <div className="p-3 bg-[#0c0e12] border border-slate-800 rounded-lg text-center font-mono">
              <span className="block text-[8px] uppercase text-slate-500 tracking-wider">Total in Circulation</span>
              <span className="text-lg font-bold text-blue-400 flex items-center justify-center gap-0.5 mt-0.5">
                <Wallet className="w-3.5 h-3.5" />
                {totalSPInCirculation.toLocaleString()} <span className="text-[10px]">SP</span>
              </span>
            </div>
            
            <div className="p-3 bg-[#0c0e12] border border-slate-800 rounded-lg text-center font-mono">
              <span className="block text-[8px] uppercase text-slate-500 tracking-wider">Highest Class Score</span>
              <span className="text-lg font-bold text-emerald-400 flex items-center justify-center gap-0.5 mt-0.5">
                <Flame className="w-4 h-4" />
                {highestPoints.toLocaleString()} <span className="text-[10px]">SP</span>
              </span>
            </div>

            <div className="p-3 bg-[#0c0e12] border border-slate-800 rounded-lg text-center font-mono col-span-2 sm:col-span-1">
              <span className="block text-[8px] uppercase text-slate-500 tracking-wider">Student Nodes</span>
              <span className="text-lg font-bold text-amber-500 flex items-center justify-center gap-1 mt-0.5">
                <Users className="w-4 h-4" />
                {enrolledCount} <span className="text-[10px]">Units</span>
              </span>
            </div>
          </div>
        </div>

        {/* SYSTEM ACCESS SWITCH TERMINALS */}
        <div className="flex items-center justify-center gap-4 max-w-md mx-auto bg-[#0f1115] p-1.5 border border-slate-800 rounded-xl relative">
          <button
            onClick={() => setSelectedRole('student')}
            className={`flex-1 py-3 text-xs font-mono font-bold uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              selectedRole === 'student'
                ? 'bg-blue-600/15 text-blue-400 border border-blue-500/40 shadow-[0_0_15px_rgba(37,99,235,0.15)] font-extrabold'
                : 'text-slate-500 hover:text-slate-350 hover:bg-slate-900/30'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            Student Terminal
          </button>
          
          <button
            onClick={() => setSelectedRole('chairman')}
            className={`flex-1 py-3 text-xs font-mono font-bold uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
              selectedRole === 'chairman'
                ? 'bg-amber-600/15 text-amber-300 border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)] font-extrabold'
                : 'text-slate-500 hover:text-slate-350 hover:bg-slate-900/30'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Chairman Control
          </button>
        </div>

        {/* ERROR BOX */}
        {errorMsg && (
          <div className="p-4 bg-red-950/40 border border-red-500/30 rounded-xl text-red-300 font-mono text-xs text-center flex items-center justify-center gap-2 max-w-lg mx-auto">
            <span>⚠️ ERROR Matrix Failure: {errorMsg}</span>
            <button onClick={fetchState} className="underline text-red-400 hover:text-red-200">Re-verify</button>
          </div>
        )}

        {/* GUIDELINES DRAWER TOGGLE TAB */}
        <div className="max-w-xl mx-auto text-center">
          <button
            onClick={() => setShowRulesMap(!showRulesMap)}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0f1115] border border-slate-800 rounded-full text-xs font-mono text-slate-400 hover:text-blue-400 transition-all cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>S-System Rules & Grading Standard Manual</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${showRulesMap ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {showRulesMap && state && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mt-3 text-left max-w-lg mx-auto p-5 bg-[#161a1f] border border-slate-800 rounded-xl space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-mono font-bold uppercase text-emerald-400 border-b border-emerald-500/20 pb-1 flex items-center gap-1">
                      <span>🟢 Earn Credits</span>
                    </h4>
                    <ul className="space-y-1 text-[11px] font-sans text-slate-400">
                      {state.rules.filter(r => r.type === 'credit').map(r => (
                        <li key={r.id} className="flex justify-between items-start gap-1">
                          <span>• {r.behavior}</span>
                          <span className="font-mono text-emerald-400 font-bold whitespace-nowrap">+{r.points} SP</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-xs font-mono font-bold uppercase text-red-400 border-b border-red-500/20 pb-1 flex items-center gap-1">
                      <span>🔴 Demerit Penalties</span>
                    </h4>
                    <ul className="space-y-1 text-[11px] font-sans text-slate-400">
                      {state.rules.filter(r => r.type === 'penalty').map(r => (
                        <li key={r.id} className="flex justify-between items-start gap-1">
                          <span>• {r.behavior}</span>
                          <span className="font-mono text-red-500 font-bold whitespace-nowrap">-{r.points} SP</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-500 leading-snug">
                  <p className="font-bold">METRIC RULES REGISTRY DIRECTIVE:</p>
                  <p>In the Advanced S-System, Point allocations and Demerits impact student class rankings dynamically. Points are used to redeem standard food, privileges or requests.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ACTIVE TERMINAL SHEET VIEW */}
        <div className="w-full">
          <AnimatePresence mode="wait">
            {selectedRole === 'student' && state && (
              <motion.div
                key="student-view"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                transition={{ duration: 0.25 }}
              >
                <MemberProfile
                  state={state}
                  onRefresh={fetchState}
                  onTransferPoints={handleTransferPoints}
                  onBuyReward={handleBuyReward}
                />
              </motion.div>
            )}

            {selectedRole === 'chairman' && state && (
              <motion.div
                key="chairman-view"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.25 }}
              >
                <AdminPanel
                  state={state}
                  onRefresh={fetchState}
                  onGrantPoints={handleGrantPoints}
                  onProcessApproval={handleProcessApproval}
                  onManageMembers={handleManageMembers}
                  onManageRewards={handleManageRewards}
                  onManageRules={handleManageRules}
                  onResetSystem={handleResetSystem}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}
