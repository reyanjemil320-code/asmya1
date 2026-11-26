'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, MessageSquare, Megaphone } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { useStore } from '@/lib/store'
import { t } from '@/lib/i18n'
import UserAvatar from './UserAvatar'

export default function NotificationBell() {
  const { language, user, chats, unreadCounts, announcements, setView, setCurrentChat, clearUnread } = useStore()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // ── Close dropdown on outside click ────────────────────────────────────
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const label = (en: string, am: string, ar: string) =>
    language === 'am' ? am : language === 'ar' ? ar : en

  // ── Unread chats (badge + list) ────────────────────────────────────────
  const unreadChats = chats
    .map((c) => ({ chat: c, count: unreadCounts[c.id] || 0 }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const totalUnread = Object.values(unreadCounts).reduce((s, n) => s + n, 0)

  // ── Recent announcements (last 3 days) ─────────────────────────────────
  const threeDaysAgo = Date.now() - 3 * 24 * 60 * 60 * 1000
  const recentAnnouncements = (announcements || [])
    .filter((a) => new Date(a.createdAt).getTime() > threeDaysAgo)
    .slice(0, 4)

  const hasNotifications = unreadChats.length > 0 || recentAnnouncements.length > 0

  const chatDisplayName = (chat: (typeof chats)[number]) => {
    const isDM = chat.type === 'DM' || chat.type === 'DIRECT'
    if (!isDM) return chat.name
    const other = chat.members.find((m) => m.id !== user?.id)
    return other?.displayName ?? chat.name
  }

  const openChat = (chatId: string) => {
    const chat = chats.find((c) => c.id === chatId)
    if (chat) {
      setCurrentChat(chat)
      clearUnread(chatId)
      setView('chat')
    }
    setIsOpen(false)
  }

  const openAnnouncements = () => {
    setView('announcements')
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="btn-icon-glass p-2 relative"
        aria-label={t(language, 'notifications.title')}
      >
        <Bell className="w-4.5 h-4.5" />
        {totalUnread > 0 && (
          <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1 z-10">
            {totalUnread > 99 ? '99+' : totalUnread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute end-0 top-full mt-1.5 glass-card py-2 min-w-[280px] max-w-[320px] z-50 max-h-[70vh] overflow-y-auto"
          >
            <p className="text-xs font-semibold text-muted-foreground px-4 py-1.5 uppercase tracking-wide">
              {t(language, 'notifications.title')}
            </p>

            {!hasNotifications && (
              <p className="text-xs text-muted-foreground text-center py-4">
                {t(language, 'notifications.noNotifications')}
              </p>
            )}

            {/* Unread chats */}
            {unreadChats.length > 0 && (
              <div>
                <p className="text-[10px] font-medium text-amber-400/80 px-4 pt-1.5 pb-1 uppercase">
                  {label('Messages', 'መልእክቶች', 'الرسائل')}
                </p>
                {unreadChats.map(({ chat, count }) => {
                  const isDM = chat.type === 'DM' || chat.type === 'DIRECT'
                  const other = isDM ? chat.members.find((m) => m.id !== user?.id) : null
                  return (
                    <button
                      key={chat.id}
                      onClick={() => openChat(chat.id)}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-start hover:bg-white/5 transition-colors"
                    >
                      {other ? (
                        <UserAvatar user={other} size="sm" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-[#2b5278]/60 flex items-center justify-center flex-shrink-0">
                          <MessageSquare className="w-4 h-4 text-[#419fd9]" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{chatDisplayName(chat)}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {count} {label('new message' + (count > 1 ? 's' : ''), 'አዲስ መልእክት', 'رسالة جديدة')}
                        </p>
                      </div>
                      <span className="min-w-[20px] h-5 rounded-full bg-[#419fd9] text-white text-[11px] font-semibold flex items-center justify-center px-1.5 flex-shrink-0">
                        {count > 99 ? '99+' : count}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Recent announcements */}
            {recentAnnouncements.length > 0 && (
              <div>
                <p className="text-[10px] font-medium text-amber-400/80 px-4 pt-1.5 pb-1 uppercase">
                  {t(language, 'dashboard.announcements') || label('Announcements', 'ማሳወቂያዎች', 'الإعلانات')}
                </p>
                {recentAnnouncements.map((a) => (
                  <button
                    key={a.id}
                    onClick={openAnnouncements}
                    className="w-full flex items-start gap-2.5 px-4 py-2 text-start hover:bg-white/5 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Megaphone className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.title}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {a.content?.substring(0, 60)}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                        {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
