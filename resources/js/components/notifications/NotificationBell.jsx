import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Check,
  CheckCheck,
  Info,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  ChevronRight,
  X,
} from 'lucide-react';
import { notificationApi } from '../../api/notifications';

export default function NotificationBell() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const { data: notifData, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await notificationApi.getNotifications();
      return res.success ? res : { unread_count: 0, data: [] };
    },
    refetchInterval: 60000,
  });

  const unreadCount = notifData?.unread_count || 0;
  const notifications = notifData?.data || [];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isOpen]);

  const handleMarkAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await notificationApi.markAsRead(id);
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleActionClick = (notification) => {
    if (!notification.is_read) {
      handleMarkAsRead(notification.id);
    }
    setIsOpen(false);
    if (notification.action_url) {
      if (notification.action_url.startsWith('http')) {
        window.open(notification.action_url, '_blank');
      } else {
        navigate(notification.action_url);
      }
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />;
      case 'alert':
        return <AlertOctagon className="w-4 h-4 text-rose-600 shrink-0" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-[#6B4E96] shrink-0" />;
    }
  };

  return (
    <div className="relative shrink-0" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) refetch();
        }}
        aria-label="View notifications"
        aria-expanded={isOpen}
        className="relative p-2.5 rounded-xl text-[#29243A] bg-[#F7F3FA] hover:bg-[#E9DFF2] border border-[#EEE9F1] transition-colors cursor-pointer"
        title="In-app Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span
            data-keep-white="true"
            className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white shadow-sm"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute -right-12 sm:right-0 top-full mt-2.5 w-[calc(100vw-1.5rem)] max-w-sm sm:w-96 rounded-2xl bg-white border border-[#EEE9F1] shadow-[0_20px_48px_-12px_rgba(41,36,58,0.2)] z-[150] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#EEE9F1] bg-[#FAF8FC]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-[#29243A]">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-[#6B4E96] hover:text-[#29243A] font-semibold flex items-center gap-1 transition cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="sm:hidden p-1 rounded-lg text-[#77717E] hover:text-[#29243A] hover:bg-[#F7F3FA]"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="max-h-[65dvh] sm:max-h-[380px] overflow-y-auto overscroll-contain divide-y divide-[#EEE9F1]">
            {notifications.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-[#F7F3FA] border border-[#E9DFF2] flex items-center justify-center mx-auto text-[#77717E]">
                  <Bell className="w-5 h-5" />
                </div>
                <p className="text-xs text-[#29243A] font-semibold">No notifications right now.</p>
                <p className="text-[11px] text-[#77717E]">You are all caught up!</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => item.action_url && handleActionClick(item)}
                  className={`p-3.5 transition-colors relative flex items-start gap-3 ${
                    item.action_url ? 'cursor-pointer hover:bg-[#F7F3FA]' : 'hover:bg-[#FAF8FC]'
                  } ${!item.is_read ? 'bg-[#F7F3FA]/80' : 'bg-white'}`}
                >
                  <div className="mt-0.5">{getTypeIcon(item.type)}</div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className={`text-xs leading-snug ${!item.is_read ? 'font-bold text-[#29243A]' : 'font-medium text-[#4B445A]'}`}>
                        {item.title}
                      </h4>
                      {!item.is_read && (
                        <button
                          type="button"
                          onClick={(e) => handleMarkAsRead(item.id, e)}
                          title="Mark as read"
                          className="shrink-0 p-1 rounded-md text-[#77717E] hover:text-emerald-600 hover:bg-emerald-50 transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-[#77717E] leading-relaxed break-words">
                      {item.message}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-[#8E8798] font-mono">
                        {item.created_at_human}
                      </span>
                      {item.action_url && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#6B4E96] hover:text-[#29243A]">
                          {item.action_label || 'View'}
                          <ChevronRight className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-2 bg-[#FAF8FC] border-t border-[#EEE9F1] text-[10px] text-[#77717E] text-center">
            RaabtaNow Security &amp; Matchmaking Updates
          </div>
        </div>
      )}
    </div>
  );
}
