import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, KeyRound, QrCode, ArrowLeftRight, TrendingUp, TrendingDown,
  ShoppingBag, Eye, EyeOff, ShieldCheck, Camera, CreditCard, RotateCw, AlertTriangle
} from 'lucide-react';
import { SystemState, Member, RewardItem, BehaviorRule, Transaction } from '../types';
import QRCodeDisplay from './QRCodeDisplay';

interface MemberProfileProps {
  state: SystemState;
  onRefresh: () => void;
  onTransferPoints: (fromId: string, toId: string, amount: number, description: string, pin: string) => Promise<void>;
  onBuyReward: (memberId: string, rewardId: string, pin: string) => Promise<void>;
}

export default function MemberProfile({
  state,
  onRefresh,
  onTransferPoints,
  onBuyReward
}: MemberProfileProps) {
  // Login Profile State
  const [activeMemberId, setActiveMemberId] = useState('');
  const [memberPin, setMemberPin] = useState('');
  const [isLogged, setIsLogged] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  // Authenticated Member Pointer
  const activeMember = state.members.find(m => m.id === activeMemberId);

  // Transfer Dialog State
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferPin, setTransferPin] = useState('');
  const [transferError, setTransferError] = useState('');
  const [transferSuccess, setTransferSuccess] = useState('');

  // Scanning Modal Emulator State
  const [isScanActive, setIsScanActive] = useState(false);
  const [scannedPayload, setScannedPayload] = useState('');
  const [simulateScanTarget, setSimulateScanTarget] = useState('');
  const [pinConfirmation, setPinConfirmation] = useState('');
  const [pointsConfirmation, setPointsConfirmation] = useState('');
  const [scanActionTarget, setScanActionTarget] = useState<{
    type: 'member' | 'reward';
    id: string;
    name: string;
    cost?: number;
  } | null>(null);

  // Active sub-section within student card
  const [activePortalView, setActivePortalView] = useState<'balance' | 'catalog' | 'payments'>('balance');

  // Redemption Confirmation States
  const [redemptionTarget, setRedemptionTarget] = useState<RewardItem | null>(null);
  const [redemptionPin, setRedemptionPin] = useState('');
  const [redemptionError, setRedemptionError] = useState('');
  const [redemptionSuccess, setRedemptionSuccess] = useState('');

  // Scanning Success confirmation message state
  const [scanSuccessMessage, setScanSuccessMessage] = useState('');

  // Handle Log In
  const handleLogIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMemberId) return;
    const member = state.members.find(m => m.id === activeMemberId);
    const pinMatches = member && (member.pin === memberPin || (!member.pin && memberPin === ''));
    if (member && pinMatches) {
      setIsLogged(true);
      setLoginError('');
      setMemberPin('');
    } else {
      setLoginError('Invalid verification key. Access de-authorized.');
      setMemberPin('');
    }
  };

  const handleLogOut = () => {
    setIsLogged(false);
    setActiveMemberId('');
    setActivePortalView('balance');
    setScanActionTarget(null);
    setIsScanActive(false);
  };

  // Direct Transfer UPI Submit
  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember || !transferTargetId || !transferAmount) return;
    if (activeMember.pin && !transferPin) return;
    setTransferError('');
    setTransferSuccess('');

    if (activeMember.points < Number(transferAmount)) {
      setTransferError('Transaction rejected: Insufficient points balance.');
      return;
    }

    if (activeMember.pin && transferPin !== activeMember.pin) {
      setTransferError('Authorization failed: Incorrect member PIN.');
      return;
    }

    try {
      const recipient = state.members.find(m => m.id === transferTargetId);
      await onTransferPoints(
        activeMember.id,
        transferTargetId,
        Number(transferAmount),
        transferNotes || `Direct transfer to ${recipient?.name}`,
        transferPin
      );

      setTransferSuccess(`Successfully transferred ${transferAmount} SP to ${recipient?.name}!`);
      setTransferAmount('');
      setTransferNotes('');
      setTransferPin('');
      setTimeout(() => {
        setTransferSuccess('');
        setIsTransferring(false);
      }, 3000);
    } catch (err: any) {
      setTransferError(err.message || 'Direct S-System transfer error.');
    }
  };

  // Redeem Reward Confirmation
  const handleRedeemReward = (rewardId: string, cost: number) => {
    if (!activeMember) return;
    const targetItem = state.rewards.find(r => r.id === rewardId);
    if (!targetItem) return;

    setRedemptionTarget(targetItem);
    setRedemptionPin('');
    setRedemptionSuccess('');
    
    if (activeMember.points < cost) {
      setRedemptionError('Error: Insufficient Private Points!');
    } else {
      setRedemptionError('');
    }
  };

  const handleExecuteRedemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember || !redemptionTarget) return;

    setRedemptionError('');
    setRedemptionSuccess('');

    if (activeMember.points < redemptionTarget.cost) {
      setRedemptionError('Error: Insufficient points!');
      return;
    }

    if (activeMember.pin && redemptionPin !== activeMember.pin) {
      setRedemptionError('Error: Unauthorized / Incorrect PIN!');
      return;
    }

    try {
      await onBuyReward(activeMember.id, redemptionTarget.id, redemptionPin);
      setRedemptionSuccess('Redemption completed successfully! Private points deducted.');
      onRefresh();
      // Auto-close modal after 2 seconds
      setTimeout(() => {
        setRedemptionTarget(null);
        setRedemptionSuccess('');
      }, 2000);
    } catch (err: any) {
      setRedemptionError(err.message || 'Failed to submit redemption request.');
    }
  };

  // Simulated Scanner Action
  const handleSimulateScan = () => {
    if (!activeMember || !simulateScanTarget) return;
    setTransferError('');
    
    // Parse simulated target selection (format: "member:id" or "reward:id")
    const [scannedType, scannedId] = simulateScanTarget.split(':');

    if (scannedType === 'member') {
      const targetMember = state.members.find(m => m.id === scannedId);
      if (targetMember) {
        if (targetMember.id === activeMember.id) {
          setTransferError('Cannot transfer private points to yourself.');
          return;
        }
        setScanActionTarget({
          type: 'member',
          id: targetMember.id,
          name: targetMember.name
        });
        setScannedPayload(`anhs-pay://member?id=${targetMember.id}&name=${encodeURIComponent(targetMember.name)}`);
      }
    } else if (scannedType === 'reward') {
      const targetReward = state.rewards.find(r => r.id === scannedId);
      if (targetReward) {
        setScanActionTarget({
          type: 'reward',
          id: targetReward.id,
          name: targetReward.title,
          cost: targetReward.cost
        });
        setScannedPayload(`anhs-pay://reward?id=${targetReward.id}&cost=${targetReward.cost}&title=${encodeURIComponent(targetReward.title)}`);
      }
    }
  };

  const handleExecuteScanPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember || !scanActionTarget) return;
    if (activeMember.pin && !pinConfirmation) return;
    setTransferError('');

    if (activeMember.pin && pinConfirmation !== activeMember.pin) {
      setTransferError('Authorization failed: Incorrect PIN.');
      return;
    }

    try {
      if (scanActionTarget.type === 'member') {
        if (!pointsConfirmation || Number(pointsConfirmation) <= 0) {
          setTransferError('Please provide a valid transfer point amount.');
          return;
        }
        await onTransferPoints(
          activeMember.id,
          scanActionTarget.id,
          Number(pointsConfirmation),
          `UPI QR S-System Payment to ${scanActionTarget.name}`,
          pinConfirmation
        );
        setScanSuccessMessage(`Successfully transferred ${pointsConfirmation} SP to ${scanActionTarget.name}!`);
      } else if (scanActionTarget.type === 'reward') {
        await onBuyReward(activeMember.id, scanActionTarget.id, pinConfirmation);
        setScanSuccessMessage(`Redemption completed for ${scanActionTarget.name}! Private points deducted.`);
      }

      onRefresh();

      // Close state
      setTimeout(() => {
        setIsScanActive(false);
        setScanActionTarget(null);
        setSimulateScanTarget('');
        setPinConfirmation('');
        setPointsConfirmation('');
        setScanSuccessMessage('');
      }, 2500);
    } catch (err: any) {
      setTransferError(err.message || 'Payment execution failure.');
    }
  };

  // Filter Transactions
  const personalTransactions = state.transactions
    .filter(t => t.fromId === activeMemberId || t.toId === activeMemberId)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // LOGIN SCREEN
  if (!isLogged) {
    return (
      <div className="max-w-md mx-auto p-8 rounded-2xl bg-[#0f1115] border border-slate-800 relative overflow-hidden my-4 shadow-xl font-sans text-slate-300">
        <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-blue-500/50"></div>
        <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-blue-500/50"></div>
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-blue-500/50"></div>
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-blue-500/50"></div>

        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-xl bg-blue-950/30 border border-blue-500/30 flex items-center justify-center mb-4">
            <KeyRound className="w-8 h-8 text-blue-400" />
          </div>
          <h2 className="text-xl font-sans font-bold text-white tracking-tight uppercase">S-System Student Card</h2>
          <p className="text-xs text-blue-400 tracking-widest font-mono uppercase mb-6 mt-1">Personal Private Balance Terminal</p>

          <form onSubmit={handleLogIn} className="w-full space-y-4">
            <div className="text-left space-y-1.5">
              <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Select Family Node Profile</label>
              <select
                value={activeMemberId}
                onChange={(e) => {
                  setActiveMemberId(e.target.value);
                  setLoginError('');
                }}
                required
                className="w-full bg-[#0a0a0a] text-sm text-white px-3 py-2.5 border border-slate-850 rounded focus:border-blue-500 focus:outline-none"
              >
                <option value="">-- Choose Profile --</option>
                {state.members.filter(m => m.role !== 'chairman').map(m => ( // Students only
                  <option key={m.id} value={m.id}>{m.avatar} {m.name}</option>
                ))}
              </select>
            </div>

            {activeMemberId && !state.members.find(m => m.id === activeMemberId)?.pin ? (
              <div className="p-3 bg-blue-950/20 border border-blue-500/20 rounded font-mono text-xs text-blue-400 text-center uppercase tracking-wide">
                🔓 Profile is PIN-free. Direct access permitted.
              </div>
            ) : (
              <div className="text-left space-y-1.5">
                <label className="block text-xs uppercase tracking-wider text-slate-400 font-mono">Personal Secret PIN Passcode</label>
                <input
                  type="password"
                  maxLength={4}
                  value={memberPin}
                  onChange={(e) => {
                    setMemberPin(e.target.value.replace(/\D/g, ''));
                    setLoginError('');
                  }}
                  disabled={!activeMemberId}
                  placeholder="••••"
                  className="w-full text-center tracking-[1.5em] text-2xl font-bold font-mono py-2.5 bg-[#0a0a0a] rounded border border-slate-850 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-40"
                />
              </div>
            )}

            {loginError && (
              <div className="p-3 border border-red-500/20 bg-red-950/20 rounded text-red-400 text-xs text-center flex items-center justify-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!activeMemberId || (state.members.find(m => m.id === activeMemberId)?.pin ? memberPin.length !== 4 : false)}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-850 disabled:text-slate-500 transition-all text-white font-bold text-sm tracking-widest uppercase rounded cursor-pointer disabled:cursor-not-allowed border border-blue-500/30"
            >
              Verify Credentials
            </button>
          </form>

          <p className="mt-4 text-[10px] text-slate-500 uppercase font-mono">Ensure secure authorization. Keep your personal S-System passcode confidential.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl bg-[#0f1115] border border-slate-800 overflow-hidden font-sans relative">
      {/* Dynamic S-System Holographic Student Header Card */}
      <div className="p-6 bg-gradient-to-r from-blue-950/20 via-[#161a1f] to-slate-950/10 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-5 relative">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/3 rounded-full blur-3xl"></div>

        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#0a0a0a] border border-slate-850 rounded-xl flex items-center justify-center text-3xl shadow-lg relative">
            <span>{activeMember?.avatar}</span>
            <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-blue-500 border border-slate-900 flex items-center justify-center text-[10px] text-slate-900 font-bold font-mono">
              {activeMember?.classRank}
            </div>
          </div>
          <div className="text-left">
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              {activeMember?.name}
              <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono border uppercase tracking-wider ${
                activeMember?.classRank === 'A' ? 'bg-blue-550/10 text-blue-400 border-blue-550/30' :
                activeMember?.classRank === 'B' ? 'bg-emerald-555/10 text-emerald-300 border-emerald-555/30' :
                activeMember?.classRank === 'C' ? 'bg-amber-555/10 text-amber-300 border-amber-555/30' :
                'bg-red-555/10 text-red-300 border-red-555/30'
              }`}>
                Class {activeMember?.classRank} Node
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-0.5 uppercase tracking-widest flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              S-System Account: Active Verification
            </p>
          </div>
        </div>

        {/* SP BAR */}
        <div className="bg-[#0a0a0a] border border-slate-850 px-6 py-3 rounded-xl flex flex-col items-center sm:items-end justify-center shadow-lg min-w-[150px]">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Private Points Balance</span>
          <span className="text-2xl font-bold font-mono text-blue-400 flex items-center gap-1">
            {activeMember?.points.toLocaleString()}
            <span className="text-xs text-blue-500/80 tracking-normal font-sans font-medium">SP</span>
          </span>
        </div>
      </div>

      {/* PORTAL ACTIONS NAVIGATION SWITCHER */}
      <div className="p-2.5 bg-[#0a0a0a] border-b border-slate-800 flex items-center justify-center gap-3">
        <button
          onClick={() => setActivePortalView('balance')}
          className={`px-4 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
            activePortalView === 'balance' 
              ? 'bg-blue-600/20 border border-blue-550/50 text-blue-400' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/10'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          History Feed
        </button>
        <button
          onClick={() => setActivePortalView('payments')}
          className={`px-4 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
            activePortalView === 'payments' 
              ? 'bg-blue-600/20 border border-blue-550/50 text-blue-400' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/10'
          }`}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          UPI Transfers
        </button>
        <button
          onClick={() => setActivePortalView('catalog')}
          className={`px-4 py-1.5 text-xs font-mono font-bold tracking-wider rounded uppercase transition-all flex items-center gap-1.5 cursor-pointer ${
            activePortalView === 'catalog' 
              ? 'bg-blue-600/20 border border-blue-550/50 text-blue-400' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/10'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Spend Points
        </button>
      </div>

      {/* VIEW PANEL ROUTING */}
      <div className="p-6">
        <AnimatePresence mode="wait">
          {activePortalView === 'balance' && (
            <motion.div
              key="history-feed"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-mono tracking-widest text-blue-400 uppercase">Private Point Transaction History</h3>
                <button 
                  onClick={onRefresh}
                  className="text-xs text-slate-500 hover:text-blue-400 flex items-center gap-1 font-mono hover:scale-105 active:scale-95 duration-200 cursor-pointer"
                >
                  <RotateCw className="w-3 h-3 animate-spin duration-3000" /> Refresh Ledger
                </button>
              </div>

              {personalTransactions.length === 0 ? (
                <div className="text-center py-10 bg-[#0a0a0a] border border-slate-850 rounded-xl font-mono text-slate-500">
                  Transaction stream empty. No active logs found in matrix.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {personalTransactions.map((tx) => {
                    const isCredit = tx.toId === activeMemberId;
                    const counterpartId = isCredit ? tx.fromId : tx.toId;
                    const counterpart = state.members.find(m => m.id === counterpartId);
                    
                    let senderLabel = "";
                    if (tx.fromId === "system_head") senderLabel = "👑 S-System Chairman";
                    else if (tx.fromId === "system_penalty") senderLabel = "⚡ S-System Penalty Unit";
                    else senderLabel = counterpart?.name || "Family Node";

                    let typeLabel = "";
                    if (tx.type === 'earn') typeLabel = "Administrative Credit";
                    else if (tx.type === 'penalty') typeLabel = "Behavior Demerit";
                    else if (tx.type === 'transfer') typeLabel = `P2P Transfer`;
                    else if (tx.type === 'spend') typeLabel = `Store Purchase`;

                    return (
                      <div key={tx.id} className="p-3 bg-[#161a1f] border border-slate-850 hover:bg-[#1e232b] transition-all rounded-xl flex items-center justify-between gap-4">
                        <div className="text-left space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className={`text-[9px] px-1.5 py-0.5 font-mono uppercase font-black rounded-sm border ${
                              tx.type === 'earn' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                              tx.type === 'penalty' ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                              tx.type === 'transfer' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
                              'bg-amber-500/10 border-amber-500/30 text-amber-500'
                            }`}>
                              {typeLabel}
                            </span>
                            
                            {tx.status === 'pending_approval' && (
                              <span className="text-[9px] font-mono uppercase text-amber-500 animate-pulse font-bold bg-amber-550/10 px-1 py-0.5 rounded border border-amber-550/20">AWAITING SYSTEM CAPTAIN</span>
                            )}
                          </div>
                          
                          <p className="text-sm font-sans font-semibold text-slate-200 mt-1">{tx.description}</p>
                          <p className="text-xs text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                            <span>Authorizer: {senderLabel}</span>
                            <span>•</span>
                            <span>{new Date(tx.timestamp).toLocaleTimeString() || "Live Node"}</span>
                          </p>
                        </div>

                        <div className="flex-shrink-0 text-right font-mono font-bold text-base">
                          <span className={isCredit ? 'text-emerald-400' : 'text-red-400'}>
                            {isCredit ? `+` : `-`}{tx.amount} <span className="text-xs">SP</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {activePortalView === 'payments' && (
            <motion.div
              key="payments-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {/* UPI QR RECEIVER */}
              <div className="space-y-4">
                <div className="border-b border-slate-800 pb-2 text-left">
                  <h3 className="text-xs font-mono tracking-widest text-blue-400 uppercase">My S-System UPI Receive QR</h3>
                  <p className="text-[11px] text-slate-400">Show this QR code to some else to receive Private Points instantly.</p>
                </div>

                {activeMember && (
                  <QRCodeDisplay
                    title={`${activeMember.name}'s Point Node`}
                    subtitle="ANHS S-SYSTEM MEMBER UPI"
                    data={`anhs-pay://member?id=${activeMember.id}&name=${encodeURIComponent(activeMember.name)}`}
                  />
                )}
              </div>

              {/* DIRECT TRANSFER AND SCAN EMULATOR */}
              <div className="space-y-5">
                {/* CYBERNETIC SCANNER MODAL TRIGGER */}
                <div className="bg-[#161a1f] border border-slate-800 p-5 rounded-xl space-y-4 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/3 rounded-full blur-xl"></div>
                  
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/10 border border-blue-500/35 rounded text-blue-400 animate-pulse">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-sm uppercase font-mono tracking-wider text-blue-400 font-bold">ANHS S-System QR Scanner</h4>
                      <p className="text-xs text-slate-400">Scan someone's UPI code or catalog items to transfer or spend points.</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setIsScanActive(true);
                      setTransferError('');
                    }}
                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-550 transition-all text-white hover:shadow-[0_0_15px_rgba(37,99,235,0.20)] text-xs font-mono font-bold tracking-widest uppercase rounded border border-blue-500/30 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <QrCode className="w-4 h-4" /> Open Unified Scanner
                  </button>
                </div>

                {/* DIRECT P2P TRANSFER FORM */}
                <div className="p-5 bg-slate-900/15 border border-slate-850 rounded-xl space-y-3">
                  <h4 className="text-xs uppercase font-mono tracking-widest text-slate-400 text-left">Direct Peer-to-Peer Transfer</h4>

                  <form onSubmit={handleTransferSubmit} className="space-y-3 text-left">
                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase font-mono text-slate-400">Target Recipient Node</label>
                      <select
                        value={transferTargetId}
                        onChange={(e) => setTransferTargetId(e.target.value)}
                        required
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                      >
                        <option value="">-- Choose Recipient --</option>
                        {state.members.filter(m => m.id !== activeMember?.id).map(m => ( // Exclude current member
                          <option key={m.id} value={m.id}>{m.avatar} {m.name} ({m.points} SP / Class {m.classRank})</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase font-mono text-slate-400">Points to transfer (SP)</label>
                        <input
                          type="number"
                          min="1"
                           placeholder="e.g. 150"
                          value={transferAmount}
                          onChange={(e) => setTransferAmount(e.target.value)}
                          required
                          className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500 font-mono"
                        />
                      </div>

                      {activeMember?.pin ? (
                        <div className="space-y-1">
                          <label className="block text-[10px] uppercase font-mono text-slate-400">Authorized My PIN</label>
                          <input
                            type="password"
                            maxLength={4}
                            placeholder="••••"
                            value={transferPin}
                            onChange={(e) => setTransferPin(e.target.value.replace(/\D/g, ''))}
                            required
                            className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500 font-mono text-center tracking-widest"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1 flex flex-col justify-end whitespace-nowrap">
                          <div className="p-2.5 bg-blue-950/20 border border-blue-500/20 rounded text-[9px] text-blue-400 text-center font-mono uppercase">
                            🔓 No PIN Required
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] uppercase font-mono text-slate-400">Transfer note / comment</label>
                      <input
                        type="text"
                        placeholder="e.g. Compensation for buying dinner"
                        value={transferNotes}
                        onChange={(e) => setTransferNotes(e.target.value)}
                        className="w-full bg-[#0a0a0a] text-xs text-white p-2 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    {transferError && (
                      <div className="p-2 border border-red-500/20 bg-red-950/20 rounded text-red-400 text-[11px] font-mono text-center">
                        {transferError}
                      </div>
                    )}

                    {transferSuccess && (
                      <div className="p-2 border border-emerald-500/20 bg-emerald-950/20 rounded text-emerald-400 text-[11px] font-mono text-center">
                        {transferSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={!transferTargetId || !transferAmount || (activeMember?.pin ? transferPin.length !== 4 : false)}
                      className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-850 disabled:text-slate-500 font-mono text-xs font-bold text-white uppercase rounded transition-all cursor-pointer border border-blue-500/40"
                    >
                      Process Peer Transfer
                    </button>
                  </form>
                </div>
              </div>
            </motion.div>
          )}

          {activePortalView === 'catalog' && (
            <motion.div
              key="rewards-catalog"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="border-b border-slate-800 pb-2 text-left">
                <h3 className="text-sm font-mono tracking-widest text-blue-400 uppercase">S-System Central Redemption Store</h3>
                <p className="text-xs text-slate-400">Browse and exchange your earned S-System Private Points for family privileges, items or custom favors.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {state.rewards.map((item) => {
                  const cantAfford = (activeMember?.points || 0) < item.cost;
                  const isOutOfStock = typeof item.stock === 'number' && item.stock <= 0;
                  
                  return (
                    <div 
                      key={item.id} 
                      className={`p-4 bg-[#161a1f] border border-slate-800 rounded-xl flex flex-col justify-between text-left transition-all ${
                        cantAfford ? 'opacity-70' : 'hover:border-blue-500/40 hover:bg-[#1a2028]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-slate-500">Node Asset</span>
                          <span className="text-xs font-mono font-bold text-amber-400 bg-amber-950/15 px-2 py-0.5 rounded border border-amber-500/20">
                            {item.cost} SP
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-base font-sans pt-1 leading-tight">{item.title}</h4>
                        <p className="text-xs text-slate-400 leading-snug font-sans py-1">{item.description}</p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-850 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono text-slate-500 uppercase">STOCK: {item.stock}</span>
                        <button
                          onClick={() => handleRedeemReward(item.id, item.cost)}
                          disabled={cantAfford || isOutOfStock}
                          className="px-3.5 py-1.5 bg-blue-600 text-white font-mono text-[11px] font-bold uppercase rounded border border-blue-500/30 hover:bg-blue-550 hover:shadow-[0_0_10px_rgba(37,99,235,0.2)] transition-all disabled:bg-slate-855 disabled:text-slate-500 disabled:border-slate-800 cursor-pointer disabled:cursor-not-allowed"
                        >
                          {isOutOfStock ? 'OUT' : 'REDEEM'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FOOTER */}
      <div className="p-4 bg-[#0a0a0a] border-t border-slate-800 flex items-center justify-between font-mono text-xs">
        <span className="text-blue-500/60 uppercase select-none font-bold">Secure Student Ledger Authorized Mode</span>
        <button
          onClick={handleLogOut}
          className="px-3 py-1 bg-red-950/40 hover:bg-red-900 text-red-300 hover:text-red-100 uppercase border border-red-500/15 rounded text-[11px] transition-all cursor-pointer font-bold"
        >
          Exit Profile
        </button>
      </div>

      {/* SCANNER MODAL (Emulated + Action flow) */}
      <AnimatePresence>
        {isScanActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div className="bg-[#0f1115] border-2 border-slate-800 w-full max-w-lg rounded-2xl relative overflow-hidden font-mono shadow-2xl">
              {/* Corner brackets */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-500/50"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-500/50"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-500/50"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-500/50"></div>

              <div className="p-5 border-b border-slate-850 flex items-center justify-between">
                <div>
                  <h3 className="text-sm uppercase text-blue-400 tracking-widest font-bold">ANHS QR Scanner Viewfinder</h3>
                  <p className="text-[10px] text-slate-400 font-sans uppercase">S-System Cyber Ledger Transaction Stream</p>
                </div>
                <button
                  onClick={() => {
                    setIsScanActive(false);
                    setScanActionTarget(null);
                    setSimulateScanTarget('');
                    setPinConfirmation('');
                    setPointsConfirmation('');
                  }}
                  className="p-1 px-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded uppercase text-xs cursor-pointer"
                >
                  X Close
                </button>
              </div>

              <div className="p-6 space-y-6 flex flex-col items-center">
                {scanSuccessMessage ? (
                  <div className="text-center py-10 space-y-4 max-w-xs">
                    <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/35 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-3xl font-bold">
                      ✓
                    </div>
                    <p className="text-sm font-sans text-slate-200 font-semibold">{scanSuccessMessage}</p>
                    <p className="text-[10px] text-slate-500 italic">Updating ledger... This terminal will close momentarily.</p>
                  </div>
                ) : !scanActionTarget ? (
                  <div className="w-full space-y-5 text-center">
                    {/* Viewfinder Target */}
                    <div className="w-56 h-56 mx-auto bg-black border border-slate-850 relative flex flex-col items-center justify-center rounded-lg overflow-hidden group">
                      {/* Laser Line scanner */}
                      <div className="w-full h-0.5 bg-blue-400/80 absolute top-0 animate-[bounce_3s_infinite_linear] shadow-[0_0_10px_rgba(59,130,246,0.6)]"></div>
                      <div className="absolute inset-0 bg-gradient-to-t from-blue-950/10 via-transparent to-transparent"></div>
                      <QrCode className="w-16 h-16 text-blue-500/40 animate-pulse duration-2000" />
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest mt-2 animate-pulse font-bold">Awaiting Payload QR...</span>
                    </div>

                    <div className="space-y-4 max-w-xs mx-auto text-left">
                      <div className="space-y-1">
                        <label className="block text-[10px] uppercase font-mono text-slate-400 text-center">Select payload target for scanning code</label>
                        <select
                          value={simulateScanTarget}
                          onChange={(e) => setSimulateScanTarget(e.target.value)}
                          className="w-full bg-[#0a0a0a] text-xs text-white p-2.5 border border-slate-850 rounded focus:outline-none focus:border-blue-500"
                        >
                          <option value="">-- Choose QR to Scan --</option>
                          <optgroup label="Family UPI Nodes">
                            {state.members.filter(m => m.id !== activeMember?.id).map(m => (
                              <option key={m.id} value={`member:${m.id}`}>QR UPI: {m.name}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Rewards Codes">
                            {state.rewards.map(r => (
                              <option key={r.id} value={`reward:${r.id}`}>QR Catalog: {r.title} ({r.cost} SP)</option>
                            ))}
                          </optgroup>
                        </select>
                      </div>

                      {transferError && (
                        <p className="text-[10px] text-center text-red-400 font-mono italic">{transferError}</p>
                      )}

                      <button
                        onClick={handleSimulateScan}
                        disabled={!simulateScanTarget}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-850 disabled:text-slate-500 text-xs font-mono font-bold text-white uppercase rounded cursor-pointer transition-all border border-blue-500/30"
                      >
                        Simulate Scanning QR Code
                      </button>
                    </div>
                  </div>
                ) : (
                  /* PAY OR PURCHASE INITIATION FORM */
                  <form onSubmit={handleExecuteScanPayment} className="w-full max-w-sm space-y-4 text-left">
                    <div className="p-4 bg-black/35 border border-slate-850 rounded-lg">
                      <p className="text-xs uppercase text-slate-400 tracking-wider">Scanned Node Identified:</p>
                      <h4 className="text-lg font-bold text-blue-400 font-sans mt-0.5">{scanActionTarget.name}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">Payload Schema: {scannedPayload}</p>
                    </div>

                    {scanActionTarget.type === 'member' && (
                      <div className="space-y-1">
                        <label className="block text-xs uppercase tracking-wider text-slate-300 font-mono">Transfer Points Amount (SP)</label>
                        <input
                          type="number"
                          min="1"
                          required
                          placeholder="e.g. 200"
                          value={pointsConfirmation}
                          onChange={(e) => setPointsConfirmation(e.target.value)}
                          className="w-full bg-[#0a0a0a] text-base font-bold font-mono text-white p-2.5 border border-slate-850 rounded focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    )}

                    {scanActionTarget.type === 'reward' && (
                      <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-300 space-y-0.5">
                        <p className="font-bold">ITEM PRICE: {scanActionTarget.cost} SP</p>
                        <p className="font-sans text-[11px] leading-relaxed">This purchase will deduct {scanActionTarget.cost} SP from your account and send a redemption order to the Chairman for execution.</p>
                      </div>
                    )}

                    {activeMember?.pin ? (
                      <div className="space-y-1">
                        <label className="block text-xs uppercase tracking-wider text-slate-300 font-mono">Enter My Secret PIN</label>
                        <input
                          type="password"
                          maxLength={4}
                          required
                          placeholder="••••"
                          value={pinConfirmation}
                          onChange={(e) => setPinConfirmation(e.target.value.replace(/\D/g, ''))}
                          className="w-full tracking-[1.5em] text-center text-xl font-bold font-mono text-white p-2 bg-[#0a0a0a] border border-slate-850 rounded focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="p-3 bg-blue-950/20 border border-blue-500/10 rounded font-mono text-[11px] text-blue-400 text-center uppercase tracking-wider leading-relaxed">
                        🔓 No PIN passcode required for Kiara. Tap below to authorize instantly.
                      </div>
                    )}

                    {transferError && (
                      <div className="p-2.5 border border-red-500/25 bg-red-950/20 rounded text-red-400 text-xs text-center font-mono animate-shake">
                        {transferError}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={(activeMember?.pin ? pinConfirmation.length !== 4 : false) || (scanActionTarget.type === 'member' && !pointsConfirmation)}
                        className="flex-grow py-2.5 bg-emerald-600 font-mono text-xs font-bold text-white uppercase rounded border border-emerald-500/40 cursor-pointer disabled:bg-slate-850 disabled:text-slate-500 hover:bg-emerald-500 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)] transition-all"
                      >
                        Authorize Transaction
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScanActionTarget(null);
                          setSimulateScanTarget('');
                          setPinConfirmation('');
                          setPointsConfirmation('');
                        }}
                        className="px-4 py-2 bg-slate-900 border border-slate-850 rounded font-mono text-xs uppercase text-slate-400 hover:text-white cursor-pointer"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* REDEMPTION MODAL (Custom Confirmation Flow) */}
      <AnimatePresence>
        {redemptionTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 font-mono"
          >
            <div className="bg-[#0f1115] border-2 border-slate-800 w-full max-w-md rounded-2xl relative overflow-hidden shadow-2xl">
              {/* Corner brackets */}
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-500/50"></div>
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-500/50"></div>
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-500/50"></div>
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-500/50"></div>

              <div className="p-5 border-b border-slate-850 flex items-center justify-between">
                <div>
                  <h3 className="text-sm uppercase text-blue-400 tracking-widest font-bold">Secure Purchase Verification</h3>
                  <p className="text-[10px] text-slate-400 font-sans uppercase">S-System Ledger Debit Consent</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRedemptionTarget(null)}
                  disabled={!!redemptionSuccess}
                  className="p-1 px-2.5 bg-slate-900 border border-slate-800 text-slate-400 hover:text-white rounded uppercase text-xs cursor-pointer disabled:opacity-30"
                >
                  Cancel
                </button>
              </div>

              <div className="p-6 space-y-5">
                {redemptionSuccess ? (
                  <div className="text-center py-6 space-y-4">
                    <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/35 text-emerald-400 rounded-full flex items-center justify-center mx-auto text-3xl font-bold">
                      ✓
                    </div>
                    <p className="text-sm font-sans text-slate-200 font-bold">{redemptionSuccess}</p>
                    <p className="text-[10px] text-slate-500 italic">This transaction has been appended to the secure S-system registry ledger.</p>
                  </div>
                ) : (
                  <form onSubmit={handleExecuteRedemption} className="space-y-4 text-left">
                    <div className="p-4 bg-slate-900/45 border border-slate-850 rounded-lg space-y-1">
                      <span className="text-[10px] uppercase text-blue-500/80 tracking-widest font-bold">REDEEMING AS: {activeMember?.name}</span>
                      <h4 className="text-base font-bold text-white font-sans">{redemptionTarget.title}</h4>
                      <p className="text-xs text-slate-400 font-sans leading-relaxed">{redemptionTarget.description}</p>
                      <div className="pt-2 border-t border-slate-850/40 flex justify-between items-center text-xs">
                        <span className="text-slate-500 font-mono">My Current Points:</span>
                        <span className="font-bold text-slate-300 font-mono">{activeMember?.points} SP</span>
                      </div>
                      <div className="flex justify-between items-center text-xs pb-1">
                        <span className="text-slate-500 font-mono">Redemption Price:</span>
                        <span className="font-bold text-amber-500 font-mono">-{redemptionTarget.cost} SP</span>
                      </div>
                      <div className="pt-1.5 border-t border-slate-850 flex justify-between items-center text-xs font-bold">
                        <span className="text-slate-400 font-mono">New Points Balance:</span>
                        <span className="font-bold text-emerald-400 font-mono">{((activeMember?.points || 0) - redemptionTarget.cost)} SP</span>
                      </div>
                    </div>

                    {activeMember?.pin ? (
                      <div className="space-y-1.5">
                        <label className="block text-xs uppercase tracking-wider text-slate-300 font-mono">Enter My 4-Digit PIN Passcode</label>
                        <input
                          type="password"
                          maxLength={4}
                          required
                          placeholder="••••"
                          value={redemptionPin}
                          onChange={(e) => setRedemptionPin(e.target.value.replace(/\D/g, ''))}
                          className="w-full tracking-[1.5em] text-center text-xl font-bold font-mono text-white p-2.5 bg-[#0a0a0a] border border-slate-850 rounded focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="p-3 bg-blue-950/20 border border-blue-500/10 rounded font-mono text-[11px] text-blue-400 text-center uppercase tracking-wider leading-relaxed">
                        🔓 No PIN passcode required. Press Authorize below to consent instant debit.
                      </div>
                    )}

                    {redemptionError && (
                      <div className="p-3 border border-red-500/25 bg-red-950/20 rounded text-red-400 text-xs text-center font-mono font-bold">
                        {redemptionError}
                      </div>
                    )}

                    <div className="flex gap-2.5 pt-2">
                      <button
                        type="submit"
                        disabled={((activeMember?.points || 0) < redemptionTarget.cost) || (activeMember?.pin ? redemptionPin.length !== 4 : false)}
                        className="flex-grow py-3 bg-blue-600 hover:bg-blue-550 font-mono text-xs font-bold text-white uppercase rounded border border-blue-550/40 cursor-pointer disabled:bg-slate-850 disabled:text-slate-500 hover:shadow-[0_0_15px_rgba(37,99,235,0.25)] transition-all flex items-center justify-center gap-1.5"
                      >
                        Authorize Redemption
                      </button>
                      <button
                        type="button"
                        onClick={() => setRedemptionTarget(null)}
                        className="px-4 py-3 bg-slate-900 border border-slate-850 rounded font-mono text-xs uppercase text-slate-400 hover:text-white cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
