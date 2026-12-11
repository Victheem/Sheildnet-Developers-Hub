import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  Sparkles,
  UserCheck,
  Eye,
  X,
  CheckCircle2,
  Bot,
  RefreshCw,
  Send,
} from 'lucide-react';

export interface VisitorLeadNotification {
  id: string;
  developerId: string | null;
  visitorSessionId: string;
  visitorName: string;
  visitorContact: string | null;
  pageVisited: string;
  estateId: string | null;
  estateName: string | null;
  eventType: string;
  aiFollowedUp: boolean;
  aiFollowupChannel: string | null;
  aiFollowupMessage: string | null;
  leadScore: number;
  followUpStatus: string;
  isRead: boolean;
  createdAt: string;
}

interface LeadNotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onCountsChange?: (counts: {
    unread: number;
    visitorFollowUp: number;
    aiAutoFollowUp: number;
  }) => void;
}

export const LeadNotificationsDrawer: React.FC<LeadNotificationsDrawerProps> = ({
  isOpen,
  onClose,
  onCountsChange,
}) => {
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState<VisitorLeadNotification[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'VISITORS' | 'AI_FOLLOWUPS'>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications/leads', {
        credentials: 'include',
        headers: { 'X-Requested-With': 'ShieldNetHub' },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        onCountsChange?.({
          unread: data.unreadCount || 0,
          visitorFollowUp: data.visitorFollowUpCount || 0,
          aiAutoFollowUp: data.aiAutoFollowUpCount || 0,
        });
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [onCountsChange]);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 20000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  useEffect(() => {
    if (isOpen) {
      loadNotifications();
    }
  }, [isOpen, loadNotifications]);

  const handleAction = async (
    id: string,
    action: 'MARK_READ' | 'MARK_FOLLOWED_UP' | 'TRIGGER_AI_FOLLOWUP'
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/notifications/leads/${id}/action`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'ShieldNetHub',
        },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        await loadNotifications();
      }
    } finally {
      setBusyId(null);
    }
  };

  const visitorAlerts = notifications.filter((n) => !n.aiFollowedUp);
  const aiAlerts = notifications.filter((n) => n.aiFollowedUp);
  const visible =
    filter === 'VISITORS' ? visitorAlerts : filter === 'AI_FOLLOWUPS' ? aiAlerts : notifications;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
          >
            {/* Header */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold">
                    Visitor & AI Lead Follow-Up Notifications
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Live website visitor follow-up alerts and automated AI outreach logs.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={loadNotifications}
                  title="Refresh alerts"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2 text-xs">
              <button
                onClick={() => setFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  filter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                onClick={() => setFilter('VISITORS')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  filter === 'VISITORS'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Visitor Follow-Ups ({visitorAlerts.length})</span>
              </button>
              <button
                onClick={() => setFilter('AI_FOLLOWUPS')}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  filter === 'AI_FOLLOWUPS'
                    ? 'bg-sky-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Auto Follow-Up ({aiAlerts.length})</span>
              </button>
            </div>

            {/* Notification Feed */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {visible.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">
                  No visitor or AI lead notifications in this category yet.
                </div>
              ) : (
                visible.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border text-xs transition-all ${
                      item.aiFollowedUp
                        ? 'bg-sky-50/60 border-sky-200'
                        : item.followUpStatus === 'HUMAN_FOLLOWED_UP'
                        ? 'bg-slate-50 border-slate-200'
                        : 'bg-amber-50/50 border-amber-200 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {item.aiFollowedUp ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-sky-600 text-white px-2 py-0.5 rounded-md">
                            <Bot className="w-3 h-3" />
                            AI Auto Follow-Up Sent
                          </span>
                        ) : item.followUpStatus === 'HUMAN_FOLLOWED_UP' ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3" />
                            Followed Up
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-amber-600 text-white px-2 py-0.5 rounded-md">
                            <Eye className="w-3 h-3" />
                            Site Visitor · Needs Follow-Up
                          </span>
                        )}
                        <span className="text-[10px] font-mono font-bold text-slate-500">
                          Lead Score: {item.leadScore}/100
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="font-bold text-slate-900 text-sm">{item.visitorName}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {item.visitorContact ? `${item.visitorContact} · ` : ''}
                      Visited: <strong>{item.estateName || item.pageVisited}</strong>
                    </div>

                    {item.aiFollowedUp && item.aiFollowupMessage && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-white border border-sky-200 text-[11px] text-slate-700 leading-relaxed">
                        <div className="font-bold text-sky-700 mb-0.5 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          <span>
                            Automatic AI Lead Generation ({item.aiFollowupChannel?.replace('_', ' ') || 'AI Engine'})
                          </span>
                        </div>
                        {item.aiFollowupMessage}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {!item.aiFollowedUp && (
                        <button
                          disabled={busyId === item.id}
                          onClick={() => handleAction(item.id, 'TRIGGER_AI_FOLLOWUP')}
                          className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Run AI Auto Follow-Up</span>
                        </button>
                      )}
                      {item.followUpStatus !== 'HUMAN_FOLLOWED_UP' && (
                        <button
                          disabled={busyId === item.id}
                          onClick={() => handleAction(item.id, 'MARK_FOLLOWED_UP')}
                          className="px-3 py-1.5 bg-white hover:bg-emerald-50 border border-slate-300 hover:border-emerald-300 text-slate-800 hover:text-emerald-800 font-bold rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>Mark Followed Up</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
