import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useParams } from 'react-router-dom'
import ChatThread from '../components/ChatThread'
import { api, errorMessage } from '../lib/api'
import { formatMessageTime } from '../lib/format'
import { useShop } from '../shop/ShopContext'
import type { Conversation } from '../types'

// The chat list, with the open chat next to it.
// On a phone only one is shown at a time: the list, or the open chat.
export default function MessagesPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { refreshUnread } = useShop()

  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [error, setError] = useState('')

  const openId = id ? Number(id) : null

  const loadConversations = useCallback(() => {
    api
      .get('/conversations')
      .then((response) => setConversations(response.data.data))
      .catch((failure) => setError(errorMessage(failure)))
  }, [])

  // Load the list, then check it every 30 seconds for new messages in the other chats.
  useEffect(() => {
    loadConversations()
    const timer = window.setInterval(loadConversations, 30000)

    return () => window.clearInterval(timer)
  }, [loadConversations])

  // Something happened in the open chat: update the list and the number in the top bar.
  const handleActivity = useCallback(() => {
    loadConversations()
    refreshUnread()
  }, [loadConversations, refreshUnread])

  const hasNoChats = conversations?.length === 0 && !openId

  return (
    <section className="w-full px-margin md:px-margin-desktop py-space-xl">
      <div className="max-w-[1400px] mx-auto">
        <span className="font-label-caps text-label-caps text-outline uppercase tracking-widest block mb-space-xs">
          {t('chat.eyebrow')}
        </span>
        <h1 className="font-headline-lg text-headline-lg text-on-surface font-light tracking-tight mb-space-lg">
          {t('chat.title')}
        </h1>

        {error && <p className="font-body-md text-body-md text-error mb-space-md">{error}</p>}
        {!conversations && !error && (
          <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>
        )}

        {hasNoChats && (
          <div className="bg-surface-container-low rounded-lg p-space-xl text-center">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-medium mb-space-xs">
              {t('chat.emptyTitle')}
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">{t('chat.emptyText')}</p>
            <Link
              to="/explore"
              className="inline-flex bg-primary-container text-on-primary font-label-md text-label-md px-space-lg py-3 rounded hover:bg-primary transition-colors"
            >
              {t('common.exploreListings')}
            </Link>
          </div>
        )}

        {conversations && !hasNoChats && (
          <div className="flex h-[calc(100vh-16rem)] min-h-[480px] border border-surface-variant rounded-lg overflow-hidden bg-surface-container-lowest">
            {/* The list of chats */}
            <ul
              className={`${openId ? 'hidden md:block' : 'block'} w-full md:w-80 lg:w-96 shrink-0 overflow-y-auto md:border-r border-surface-variant`}
            >
              {conversations.map((conversation) => (
                <li key={conversation.id}>
                  <ChatListItem conversation={conversation} />
                </li>
              ))}
            </ul>

            {/* The open chat */}
            <div className={`${openId ? 'flex' : 'hidden md:flex'} flex-1 min-w-0`}>
              {openId ? (
                // The key starts the chat fresh when another one is opened.
                <ChatThread key={openId} conversationId={openId} onActivity={handleActivity} />
              ) : (
                <div className="flex-1 flex items-center justify-center p-space-lg">
                  <p className="font-body-md text-body-md text-on-surface-variant">{t('chat.pickChat')}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

function ChatListItem({ conversation }: { conversation: Conversation }) {
  const { t } = useTranslation()
  const lastMessage = conversation.last_message
  const hasUnread = conversation.unread_count > 0

  return (
    <NavLink
      to={`/messages/${conversation.id}`}
      className={({ isActive }) =>
        `flex items-center gap-space-md px-space-md py-space-md border-b border-surface-variant transition-colors ${
          isActive ? 'bg-surface-container-low' : 'hover:bg-surface-container-low'
        }`
      }
    >
      <div className="w-12 h-12 shrink-0 rounded overflow-hidden bg-surface-container-low flex items-center justify-center">
        {conversation.listing.cover_image_url ? (
          <img src={conversation.listing.cover_image_url} alt="" className="w-full h-full object-cover" />
        ) : (
          <span className="material-symbols-outlined text-outline">image</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-space-sm">
          <span className={`font-body-md text-body-md text-on-surface truncate ${hasUnread ? 'font-semibold' : ''}`}>
            {conversation.other_person.name}
          </span>
          {lastMessage && (
            <span className="shrink-0 text-[11px] text-outline">{formatMessageTime(lastMessage.created_at)}</span>
          )}
        </div>

        <span className="font-body-sm text-body-sm text-on-surface-variant truncate block">
          {conversation.listing.title}
        </span>

        <div className="flex items-center justify-between gap-space-sm">
          <span
            className={`font-body-sm text-body-sm truncate ${hasUnread ? 'text-on-surface font-medium' : 'text-outline'}`}
          >
            {lastMessage
              ? `${lastMessage.is_mine ? `${t('chat.you')}: ` : ''}${lastMessage.body ?? t('chat.photo')}`
              : t('chat.noMessages')}
          </span>

          {hasUnread && (
            <span className="shrink-0 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-primary-container text-on-primary text-[11px] font-semibold leading-none">
              {conversation.unread_count}
            </span>
          )}
        </div>
      </div>
    </NavLink>
  )
}
