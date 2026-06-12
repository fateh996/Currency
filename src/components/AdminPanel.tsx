import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, ShieldCheck, Award, AlertTriangle, Cpu, Save, Trash2, 
  Plus, Users, RotateCcw, Check, X, FileSpreadsheet, Lock, Sparkles, HelpCircle
} from 'lucide-react';
import { SystemState, Member, RewardItem, BehaviorRule, Transaction } from '../types';

interface AdminPanelProps {
  state: SystemState;
  onRefresh: () => void;
  onGrantPoints: (memberId: string, amount: number, type: 'earn' | 'penalty', description: string) => Promise<void>;
  onProcessApproval: (txId: string, action: 'approve' | 'reject') => Promise<void>;
  onManageMembers: (action: 'add' | 'edit' | 'delete', member: any) => Promise<void>;
  onManageRewards: (action: 'add' | 'delete', reward: any) => Promise<void>;
  onManageRules: (action: 'add' | 'delete', rule: any) => Promise<void>;
  onResetSystem: () => Promise<void>;
}

export default function AdminPanel({
  state,
  onRefresh,
  onGrantPoints,
  onProcessApproval,
  onManageMembers,
  onManageRewards,
  onManageRules,
  onResetSystem
}: AdminPanelProps) {
  // Authentication states
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Active Tab states within admin
  const [activeAdminTab, setActiveAdminTab] = useState<'evaluate' | 'ledger' | 'approvals' | 'directory' | 'catalog'>('evaluate');

  // Manual Ledger State
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [ledgerAmount, setLedgerAmount] = useState('');
  const [ledgerType, setLedgerType] = useState<'earn' | 'penalty'>('earn');
  const [ledgerNotes, setLedgerNotes] = useState('');
  const [ledgerSuccessMsg, setLedgerSuccessMsg] = useState('');

  // AI Evaluation State
  const [aiTargetMemberId, setAiTargetMemberId] = useState('');
  const [behaviorReport, setBehaviorReport] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    explanation: string;
    pointsChange: number;
    suggestedAction: string;
  } | null>(null);

  // Directory manage state
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberPin, setNewMemberPin] = useState('');
  const [newMemberPoints, setNewMemberPoints] = useState('');
  const [newMemberAvatar, setNewMemberAvatar] = useState('👤');

  // Catalog update states
  const [newRuleType, setNewRuleType] = useState<'credit' | 'penalty'>('credit');
  const [newRuleBehavior, setNewRuleBehavior] = useState('');
  const [newRulePoints, setNewRulePoints] = useState('');

  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardDesc, setNewRewardDesc] = useState('');
  const [newRewardCost, setNewRewardCost] = useState('');
  const [newRewardStock, setNewRewardStock] = useState('unlimited');

  // PIN validation
  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const chairman = state.members.find(m => m.role === 'chairman');
    if (chairman && adminPin === chairman.pin) {
      setIsAdminUnlocked(true);
      setPinError('');
    } else {
      setPinError('Access Denied. S-System Chairperson PIN authorized fail.');
      setAdminPin('');
    }
  };

  const handleManualPointsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId || !ledgerAmount) return;
    try {
      const member = state.members.find(m => m.id === selectedMemberId);
      await onGrantPoints(
        selectedMemberId, 
        Number(ledgerAmount), 
        ledgerType, 
        ledgerNotes || `${ledgerType === 'earn' ? 'Administrative S-System Credit' : 'Administrative Penalty Demerit'}`
      );
      setLedgerSuccessMsg(`Points adjusted successfully for ${member?.name}!`);
      setLedgerAmount('');
      setLedgerNotes('');
      setTimeout(() => setLedgerSuccessMsg(''), 4000);
    } catch {
      setPinError('Failed S-System adjust operation.');
    }
  };

  // AI Evaluator
  const handleAiEvaluate = async () => {
    if (!aiTargetMemberId || !behaviorReport.trim()) return;
    setIsAiLoading(true);
    setAiResult(null);
    try {
      const member = state.members.find(m => m.id === aiTargetMemberId);
      const res = await fetch('/api/chairman/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          behaviorDescription: behaviorReport,
          memberName: member?.name
        })
      });
      const data = await res.json();
      setAiResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleExecuteAiRec = async () => {
    if (!aiResult || !aiTargetMemberId) return;
    try {
      const type = aiResult.pointsChange >= 0 ? 'earn' : 'penalty';
      const absPoints = Math.abs(aiResult.pointsChange);
      await onGrantPoints(
        aiTargetMemberId,
        absPoints,
        type,
        `AI Evaluation Rec [${aiResult.suggestedAction}]: ${aiResult.explanation}`
      );
      setBehaviorReport('');
      setAiResult(null);
      setLedgerSuccessMsg('AI Judgment executed perfectly!');
      setTimeout(() => setLedgerSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName || !newMemberPin || !newMemberPoints) return;
    try {
      await onManageMembers('add', {
        name: newMemberName,
        points: Number(newMemberPoints),
        pin: newMemberPin,
        avatar: newMemberAvatar
      });
      setNewMemberName('');
      setNewMemberPin('');
      setNewMemberPoints('');
      setNewMemberAvatar('👤');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleBehavior || !newRulePoints) return;
    await onManageRules('add', {
      type: newRuleType,
      behavior: newRuleBehavior,
      points: Number(newRulePoints)
    });
    setNewRuleBehavior('');
    setNewRulePoints('');
  };

  const handleAddReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRewardTitle || !newRewardCost) return;
    await onManageRewards('add', {
      title: newRewardTitle,
      description: newRewardDesc,
      cost: Number(newRewardCost),
      stock: newRewardStock === 'unlimited' ? 'unlimited' : Number(newRewardStock)
    });
    setNewRewardTitle('');
    setNewRewardDesc('');
    setNewRewardCost('');
    setNewRewardStock('unlimited');
  };

  const pendingApprovals = state.transactions.filter(t => t.status === 'pending_approval');

  // Render Lock Interface if locked
  if (!isAdminUnlocked) {
    return (
      <div className="max-w-md mx-auto p-8 rounded-xl bg-[#0f1115] border border-slate-800 relative overflow-hidden my-4 shadow-2xl font-mono text-slate-300">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-full bg-amber-550/10 flex items-center justify-center border border-amber-500/30 mb-4 animate-pulse">
            <Lock className="w-8 h-8 text-amber-500" />
          </div>
          <h2 className="text-xl font-bold uppercase tracking-wider text-amber-500 mb-2">Chairman S-System Console</h2>
          <p className="text-xs text-slate-400 mb-6 uppercase tracking-tight">Administrative Council Authorization Node</p>

          <form onSubmit={handleUnlock} className="w-full space-y-4">
            <div>
              <label className="block text-left text-xs uppercase tracking-widest text-[#8a8a8a] mb-1.5 font-mono">Enter Administrative Passcode</label>
              <input
                type="password"
                maxLength={4}
                value={adminPin}
                onChange={(e) => setAdminPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="w-full text-center tracking-[1.5em] text-2xl font-bold font-mono py-2.5 bg-[#0a0a0a] rounded border border-slate-800 text-white focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/50"
              />
            </div>

            {pinError && (
              <div className="p-2 border border-red-500/40 bg-red-950/20 rounded text-red-400 text-xs text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{pinError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={adminPin.length !== 4}
              className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 disabled:bg-amber-850 hover:shadow-[0_0_15px_rgba(245,158,11,0.2)] transition-all text-white font-bold text-sm uppercase rounded cursor-pointer disabled:cursor-not-allowed border border-amber-500/40"
            >
              Verify Chairman Authority
            </button>
          </form>

          <p className="mt-4 text-[10px] text-slate-500 uppercase">Default initial code: 0000</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl bg-[#0f1115] border border-slate-800 overflow-hidden font-sans relative">
      {/* Upper high tech status header bar */}
      <div className="p-5 bg-[#161a1f] border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0a0a0a] border border-blue-500 flex items-center justify-center relative overflow-hidden shadow-[0_0_10px_rgba(37,99,235,0.2)]">
            <span className="text-xl">👑</span>
            <div className="absolute inset-0 bg-blue-500/10 animate-pulse"></div>
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              S-System Chairman Console
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 font-mono border border-blue-500/20 uppercase tracking-widest leading-none">SYSTEM HEAD</span>
            </h1>
            <p className="text-xs text-slate-400 font-mono text-[11px]">ADMIN CREDENTIAL STATUS: AUTHENTICATED [0000]</p>
          </div>
        </div>

        {/* Console Mode Switch Tab bar */}
        <div className="flex flex-wrap gap-1 bg-[#0a0a0a] p-1 border border-slate-800 rounded-lg">
          <button
            onClick={() => setActiveAdminTab('evaluate')}
            className={`px-3 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 ${
              activeAdminTab === 'evaluate' 
                ? 'bg-amber-600/20 border border-amber-500/60 text-amber-300' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            AI Evaluator
          </button>
          <button
            onClick={() => setActiveAdminTab('approvals')}
            className={`px-3 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 relative ${
              activeAdminTab === 'approvals' 
                ? 'bg-blue-600/15 border border-blue-500/40 text-blue-400' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            Approvals
            {pendingApprovals.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 border border-slate-950 text-[10px] text-white flex items-center justify-center font-bold animate-pulse">
                {pendingApprovals.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveAdminTab('ledger')}
            className={`px-3 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 ${
              activeAdminTab === 'ledger' 
                ? 'bg-blue-600/15 border border-blue-500/40 text-blue-400' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Points Ledger
          </button>
          <button
            onClick={() => setActiveAdminTab('directory')}
            className={`px-3 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 ${
              activeAdminTab === 'directory' 
                ? 'bg-blue-600/15 border border-blue-500/40 text-blue-400' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Family Roster
          </button>
          <button
            onClick={() => setActiveAdminTab('catalog')}
            className={`px-3 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 ${
              activeAdminTab === 'catalog' 
                ? 'bg-blue-600/15 border border-blue-500/40 text-blue-400' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Rules & Rewards
          </button>
        </div>
      </div>

      {ledgerSuccessMsg && (
        <div className="bg-emerald-950/60 text-emerald-300 px-4 py-2 border-b border-emerald-500/20 text-center font-mono text-xs flex items-center justify-center gap-2 animate-bounce">
          <ShieldCheck className="w-4 h-4" />
          <span>{ledgerSuccessMsg}</span>
        </div>
      )}

      {/* ADMIN VIEWS ROUTING */}
      <div className="p-6">
        <AnimatePresence mode="wait">
          {activeAdminTab === 'evaluate' && (
            <motion.div
              key="ai-evaluate"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="bg-gradient-to-br from-amber-950/20 to-[#161F30] border border-amber-500/25 p-5 rounded-xl space-y-4 relative overflow-hidden shadow-md">
                <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl"></div>
                
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-amber-500/10 border border-amber-500/30 rounded text-amber-500">
                    <Cpu className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-sm uppercase font-mono tracking-widest text-amber-400">Advanced S-System AI Evaluator</h3>
                    <p className="text-xs text-slate-400">Utilize the school's central artificial algorithm to objectively score family behavior.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Subject Node selector */}
                  <div className="md:col-span-1 space-y-1">
                    <label className="block text-xs uppercase tracking-wider text-slate-300 font-mono font-medium">Select Family Member</label>
                    <select
                      value={aiTargetMemberId}
                      onChange={(e) => setAiTargetMemberId(e.target.value)}
                      className="w-full bg-[#0B0F19] text-sm text-white px-3 py-2 border border-slate-700 rounded focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      <option value="">-- Choose Subject --</option>
                      {state.members.filter(m => m.role !== 'chairman').map(m => (
                        <option key={m.id} value={m.id}>{m.avatar} {m.name} ({m.points} SP / Class {m.classRank})</option>
                      ))}
                    </select>
                  </div>

                  {/* Report Narrative text area */}
                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-xs uppercase tracking-wider text-slate-300 font-mono font-medium">Daily Behavior Report Narrative</label>
                    <textarea
                      rows={2}
                      value={behaviorReport}
                      onChange={(e) => setBehaviorReport(e.target.value)}
                      placeholder="e.g. Keith completed his history study list flawlessly. However, he refused to take out the living room trash when politely tasked."
                      className="w-full bg-[#0B0F19] text-sm text-white px-3 py-2 border border-slate-700 rounded focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleAiEvaluate}
                    disabled={isAiLoading || !aiTargetMemberId || !behaviorReport.trim()}
                    className="flex items-center gap-2 text-xs font-mono tracking-wider font-bold text-white bg-amber-600 hover:bg-amber-500 border border-amber-500/50 hover:shadow-[0_0_15px_rgba(245,158,11,0.25)] transition-all cursor-pointer disabled:bg-slate-800 disabled:cursor-not-allowed disabled:text-slate-500 px-5 py-2.5 rounded-lg uppercase"
                  >
                    {isAiLoading ? 'Analyzing S-System Matrix...' : 'Execute AI Behavioral Audit'}
                  </button>
                </div>
              </div>

              {/* AI RESPONSE SECTION */}
              <AnimatePresence>
                {aiResult && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="p-5 bg-[#0a0a0a] border border-slate-800 rounded-xl relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 p-1 bg-blue-950/40 border-b border-l border-slate-800 text-[9px] text-blue-400 tracking-wider font-mono uppercase">Decryption Matrix: SECURE</div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                      <div className="md:col-span-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono uppercase font-bold tracking-widest">{aiResult.suggestedAction}</span>
                          <span className="text-xs text-slate-400 font-mono">Recommended Adjustment Status</span>
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed font-sans">{aiResult.explanation}</p>
                      </div>

                      <div className="md:col-span-1 text-center bg-[#161a1f] border border-slate-800 p-4 rounded-lg flex flex-col justify-center">
                        <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">S-System Delta</span>
                        <span className={`text-2xl font-bold font-mono tracking-tight my-1 ${aiResult.pointsChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {aiResult.pointsChange >= 0 ? `+${aiResult.pointsChange}` : aiResult.pointsChange} SP
                        </span>
                        <button
                          onClick={handleExecuteAiRec}
                          className="mt-2 w-full py-1.5 bg-blue-600 text-white font-mono text-xs font-bold uppercase rounded border border-blue-500/50 hover:bg-blue-500 transition-all cursor-pointer"
                        >
                          Enforce Judgment
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {activeAdminTab === 'ledger' && (
            <motion.div
              key="manual-ledger"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-[#161a1f] border border-slate-800 rounded-xl p-5 shadow-lg space-y-6"
            >
              <h3 className="text-sm font-mono tracking-widest text-blue-400 uppercase">Direct Ledger Discretionary Adjustments</h3>
              
              <form onSubmit={handleManualPointsSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div className="space-y-1.5">
                  <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Target Subject node</label>
                  <select
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    required
                    className="w-full bg-[#0a0a0a] text-sm text-white px-3 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">-- Choose Target --</option>
                    {state.members.filter(m => m.role !== 'chairman').map(m => (
                      <option key={m.id} value={m.id}>{m.avatar} {m.name} ({m.points} SP)</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Delta Operation</label>
                  <div className="grid grid-cols-2 bg-[#0a0a0a] p-1 border border-slate-800 rounded">
                    <button
                      type="button"
                      onClick={() => setLedgerType('earn')}
                      className={`py-1 text-xs font-mono font-bold uppercase rounded ${ledgerType === 'earn' ? 'bg-emerald-650 text-white border border-emerald-500' : 'text-slate-400'}`}
                    >
                      Credit (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => setLedgerType('penalty')}
                      className={`py-1 text-xs font-mono font-bold uppercase rounded ${ledgerType === 'penalty' ? 'bg-red-900/60 text-white border border-red-500/50' : 'text-slate-400'}`}
                    >
                      Demerit (-)
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Adjust Amount (SP)</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 100"
                    value={ledgerAmount}
                    onChange={(e) => setLedgerAmount(e.target.value)}
                    required
                    className="w-full bg-[#0a0a0a] text-sm text-white px-3 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Reasoning Logs</label>
                  <input
                    type="text"
                    placeholder="e.g. Cleared table and dried dishes"
                    value={ledgerNotes}
                    onChange={(e) => setLedgerNotes(e.target.value)}
                    className="w-full bg-[#0a0a0a] text-sm text-white px-3 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-4 flex justify-end pt-2">
                  <button
                    type="submit"
                    className="flex items-center gap-2 text-xs font-mono tracking-wider font-bold text-white bg-blue-600 hover:bg-blue-500 border border-blue-550/50 hover:shadow-[0_0_15px_rgba(37,99,235,0.25)] transition-all px-6 py-2 rounded uppercase cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Publish State Allocation
                  </button>
                </div>
              </form>
            </motion.div>
          )}

          {activeAdminTab === 'approvals' && (
            <motion.div
              key="pending-approvals"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-mono tracking-widest text-amber-500 uppercase">Pending S-System Redemption Alerts</h3>
                <span className="text-xs text-slate-400 font-mono tracking-wider">{pendingApprovals.length} Actions awaiting review</span>
              </div>

              {pendingApprovals.length === 0 ? (
                <div className="text-center py-10 bg-[#161a1f] border border-slate-800 rounded-xl">
                  <ShieldCheck className="w-10 h-10 text-emerald-500/60 mx-auto mb-2" />
                  <p className="text-sm text-slate-400 font-sans">No pending point spend requests located. Order in equilibrium.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingApprovals.map((tx) => {
                    const requester = state.members.find(m => m.id === tx.fromId);
                    return (
                      <div key={tx.id} className="p-4 bg-[#161a1f] border border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono font-bold uppercase tracking-wider px-2 py-0.5">APPROVAL NEEDED</span>
                            <span className="text-xs text-slate-400 font-mono">{new Date(tx.timestamp).toLocaleTimeString()}</span>
                          </div>
                          <p className="text-sm font-sans text-white">
                            <strong className="text-blue-400">{requester?.name || 'Subject Node'}</strong> wishes to redeem <strong className="text-amber-300">{tx.description}</strong> for <strong className="text-blue-400 font-mono">{tx.amount} SP</strong>.
                          </p>
                        </div>

                        <div className="flex items-center gap-2 self-end md:self-center">
                          <button
                            onClick={() => onProcessApproval(tx.id, 'approve')}
                            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 font-mono text-xs font-bold text-white uppercase rounded flex items-center gap-1 cursor-pointer border border-emerald-400/35 hover:shadow-[0_0_10px_rgba(16,185,129,0.3)] transition-all"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => onProcessApproval(tx.id, 'reject')}
                            className="px-4 py-1.5 bg-red-950/60 hover:bg-red-900 border border-red-500/30 font-mono text-xs font-bold text-red-300 uppercase rounded flex items-center gap-1 cursor-pointer transition-all"
                          >
                            <X className="w-3.5 h-3.5" /> Deny (Refund)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {activeAdminTab === 'directory' && (
            <motion.div
              key="directory-roster"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* ADD NEW MEMBER CONTAINER */}
              <div className="bg-[#161a1f] border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
                <h3 className="text-xs font-mono tracking-widest text-blue-400 uppercase">Enroll Family Subject Node</h3>
                
                <form onSubmit={handleAddMember} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
                  <div className="space-y-1.5">
                    <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Member Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Keith Jr"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      required
                      className="w-full bg-[#0a0a0a] text-xs text-white px-2.5 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Secure PIN (4 digits)</label>
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="e.g. 5231"
                      value={newMemberPin}
                      onChange={(e) => setNewMemberPin(e.target.value.replace(/\D/g, ''))}
                      required
                      className="w-full bg-[#0a0a0a] text-xs text-white px-2.5 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Initial Private Points</label>
                    <input
                      type="number"
                      placeholder="e.g. 1000"
                      value={newMemberPoints}
                      onChange={(e) => setNewMemberPoints(e.target.value)}
                      required
                      className="w-full bg-[#0a0a0a] text-xs text-white px-2.5 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Avatar Symbol</label>
                    <select
                      value={newMemberAvatar}
                      onChange={(e) => setNewMemberAvatar(e.target.value)}
                      className="w-full bg-[#0a0a0a] text-xs text-white px-2.5 py-1.5 border border-slate-800 rounded focus:border-blue-500 focus:outline-none"
                    >
                      <option value="👤">👤 Standard Member</option>
                      <option value="🎯">🎯 Strategist</option>
                      <option value="🦋">🦋 Socialite</option>
                      <option value="📚">📚 Scholar</option>
                      <option value="🏀">🏀 Athlete</option>
                      <option value="🦊">🦊 Maverick</option>
                      <option value="💫">💫 Catalyst</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-1.5 bg-blue-600 border border-blue-500 text-xs font-mono font-bold uppercase rounded cursor-pointer hover:bg-blue-550 transition-all text-white flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Enlist Subject
                  </button>
                </form>
              </div>

              {/* ENROLLED FAMILY MEMBERS TABLE */}
              <div className="bg-[#161a1f] border border-slate-800 rounded-xl overflow-hidden shadow-lg">
                <table className="w-full border-collapse text-left text-sm text-slate-300">
                  <thead className="bg-[#0f1115] font-mono text-xs uppercase tracking-wider text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="p-4">Student Subject</th>
                      <th className="p-4">Category Node</th>
                      <th className="p-4 text-center">Class Rank</th>
                      <th className="p-4 text-right">Points Balance</th>
                      <th className="p-4 text-center">Security PIN</th>
                      <th className="p-4 text-center">Audit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 font-sans">
                    {state.members.map((member) => (
                      <tr key={member.id} className="hover:bg-slate-900/30 transition-all">
                        <td className="p-4 flex items-center gap-3">
                          <span className="text-xl bg-[#0a0a0a] p-1.5 rounded border border-slate-800">{member.avatar}</span>
                          <span className="font-bold text-white text-base">{member.name}</span>
                        </td>
                        <td className="p-4">
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-mono uppercase font-bold tracking-wider ${member.role === 'chairman' ? 'bg-amber-500/15 border border-amber-500/35 text-amber-400' : 'bg-slate-800 border border-slate-700 text-slate-400'}`}>
                            {member.role === 'chairman' ? 'Institution Head' : 'Student Class Node'}
                          </span>
                        </td>
                        <td className="p-4 text-center font-mono font-bold text-lg">
                          <span className={`px-3 py-1 rounded border-b-2 ${
                            member.classRank === 'A' ? 'text-blue-400 bg-blue-950/10 border-blue-400/40' :
                            member.classRank === 'B' ? 'text-emerald-400 bg-emerald-950/10 border-emerald-400/40' :
                            member.classRank === 'C' ? 'text-amber-500 bg-amber-950/10 border-amber-500/40' :
                            'text-red-400 bg-red-950/10 border-red-400/40'
                          }`}>
                            Class {member.classRank}
                          </span>
                        </td>
                        <td className="p-4 text-right font-mono text-blue-400 font-bold text-base">
                          {member.points.toLocaleString()} SP
                        </td>
                        <td className="p-4 text-center font-mono text-xs tracking-[0.2em] text-slate-500 bg-black/10">
                          {member.pin}
                        </td>
                        <td className="p-4 text-center">
                          {member.role !== 'chairman' ? (
                            <button
                              onClick={() => {
                                if (confirm(`Confirm purge of database file for ${member.name}?`)) {
                                  onManageMembers('delete', { id: member.id });
                                }
                              }}
                              className="p-1.5 bg-red-950/60 hover:bg-red-900 border border-red-500/20 rounded text-red-400 hover:text-red-200 cursor-pointer"
                              title="Delete Member"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ) : (
                            <span className="text-xs text-slate-500 italic">- Locked -</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {activeAdminTab === 'catalog' && (
            <motion.div
              key="catalog-items"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-8"
            >
              {/* BEHAVIORS CATALOG WRITER */}
              <div className="space-y-4">
                <div className="border-b border-slate-800 pb-2">
                  <h3 className="text-sm font-mono tracking-widest text-blue-400 uppercase">Behavioral Guidelines Database</h3>
                  <p className="text-xs text-slate-400">Class guidelines for allocating credit or enforcing discipline.</p>
                </div>

                <form onSubmit={handleAddRule} className="p-4 bg-[#0a0a0a] border border-slate-800 rounded-xl space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-1 space-y-1">
                      <label className="block text-[10px] uppercase font-mono text-slate-500">Direction</label>
                      <select
                        value={newRuleType}
                        onChange={(e) => setNewRuleType(e.target.value as 'credit' | 'penalty')}
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                      >
                        <option value="credit">Credit (+)</option>
                        <option value="penalty">Penalty (-)</option>
                      </select>
                    </div>

                    <div className="col-span-2 space-y-1">
                      <label className="block text-[10px] uppercase font-mono text-slate-500">Standard behavior statement</label>
                      <input
                        type="text"
                        placeholder="e.g. Wash kitchen counters"
                        value={newRuleBehavior}
                        onChange={(e) => setNewRuleBehavior(e.target.value)}
                        required
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-end">
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase font-mono text-slate-500">Point Value (SP)</label>
                      <input
                        type="number"
                        min="5"
                        placeholder="e.g. 50"
                        value={newRulePoints}
                        onChange={(e) => setNewRulePoints(e.target.value)}
                        required
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>

                    <button
                      type="submit"
                      className="py-2 bg-blue-600 hover:bg-blue-500 border border-blue-500/40 text-xs font-mono font-bold uppercase rounded text-white flex items-center justify-center gap-1 cursor-pointer transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" /> Registry Rule
                    </button>
                  </div>
                </form>

                {/* CURRENT RULES LIST */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {state.rules.map((rule) => (
                    <div key={rule.id} className="p-3 bg-slate-900/10 border border-slate-850 rounded-lg flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-2 pr-3">
                        <span className={`px-2 py-0.5 rounded uppercase font-bold text-[9px] ${rule.type === 'credit' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' : 'bg-red-500/10 text-red-550 border border-red-500/25'}`}>
                          {rule.type === 'credit' ? `Earn SP` : `Demerit`}
                        </span>
                        <span className="text-slate-300 font-sans">{rule.behavior}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${rule.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                          {rule.type === 'credit' ? `+` : `-`}{rule.points} SP
                        </span>
                        <button
                          onClick={() => onManageRules('delete', { id: rule.id })}
                          className="p-1 hover:bg-red-950/40 hover:text-red-400 rounded text-slate-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* REWARDS CATALOG WRITER */}
              <div className="space-y-4">
                <div className="border-b border-slate-800 pb-2">
                  <h3 className="text-sm font-mono tracking-widest text-blue-400 uppercase">S-System Rewards Catalog</h3>
                  <p className="text-xs text-slate-400">Items or favors students may redeem with corporate private points.</p>
                </div>

                <form onSubmit={handleAddReward} className="p-4 bg-[#0a0a0a] border border-slate-800 rounded-xl space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1 text-left">
                      <label className="block text-[10px] uppercase font-mono text-slate-500">Reward Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Customize Lunch Menu"
                        value={newRewardTitle}
                        onChange={(e) => setNewRewardTitle(e.target.value)}
                        required
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1 text-left">
                      <label className="block text-[10px] uppercase font-mono text-slate-500">Cost (SP)</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 500"
                        value={newRewardCost}
                        onChange={(e) => setNewRewardCost(e.target.value)}
                        required
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500 font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] uppercase font-mono text-slate-500">Reward Description / Terms</label>
                    <input
                      type="text"
                      placeholder="Gives subject full control of meals choices."
                      value={newRewardDesc}
                      onChange={(e) => setNewRewardDesc(e.target.value)}
                      className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 items-end">
                    <div className="space-y-1 text-left">
                      <label className="block text-[10px] uppercase font-mono text-slate-500">Ava. Stock</label>
                      <select
                        value={newRewardStock}
                        onChange={(e) => setNewRewardStock(e.target.value)}
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                      >
                        <option value="unlimited">Infinite Stock</option>
                        <option value="1">1 Unit</option>
                        <option value="3">3 Units</option>
                        <option value="5">5 Units</option>
                        <option value="10">10 Units</option>
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="py-2 bg-blue-600 hover:bg-blue-500 border border-blue-500/40 text-xs font-mono font-bold uppercase rounded text-white flex items-center justify-center gap-1 cursor-pointer transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" /> Registry Reward
                    </button>
                  </div>
                </form>

                {/* CURRENT REWARDS */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {state.rewards.map((reward) => (
                    <div key={reward.id} className="p-3 bg-slate-900/10 border border-slate-850 rounded-lg flex items-center justify-between text-xs">
                      <div className="space-y-1 pr-3 flex-grow text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-white font-sans text-sm">{reward.title}</span>
                          <span className="text-[10px] font-mono text-slate-400 px-1 py-0.5 bg-black/25">Qty: {reward.stock}</span>
                        </div>
                        <p className="text-[11px] text-slate-400 font-sans">{reward.description}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="font-mono text-amber-500 font-bold text-sm bg-amber-950/10 border border-amber-500/20 px-2 py-0.5 rounded">
                          {reward.cost} SP
                        </span>
                        <button
                          onClick={() => onManageRewards('delete', { id: reward.id })}
                          className="p-1 hover:bg-red-950/40 hover:text-red-400 rounded text-slate-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FOOTER GENERAL ACTIONS */}
      <div className="p-4 bg-[#161a1f] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs">
        <span className="text-slate-500">S-System Mainframe Secure Console</span>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (confirm('CRITICAL ACTION REQUIRED!\nReset S-System database to standard initial school baselines? All custom member records, manual points history, and custom catalog rewards will be purged.')) {
                onResetSystem();
              }
            }}
            className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/80 border border-red-500/20 text-red-400 hover:text-red-200 uppercase rounded flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> HARD RESET DATABASE
          </button>
          
          <button
            onClick={() => setIsAdminUnlocked(false)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 hover:text-white uppercase rounded text-slate-400 flex items-center gap-1 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" /> LOCK SESSION
          </button>
        </div>
      </div>
    </div>
  );
}
