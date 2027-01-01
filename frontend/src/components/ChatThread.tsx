import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'
import ChatSaleBar from './ChatSaleBar'
import { api, errorMessage, fieldErrors } from '../lib/api'
import { formatMessageTime, formatPrice } from '../lib/format'
import { shrinkPhoto } from '../lib/photos'
import type { Conversation, Message } from '../types'

// How often the open chat asks Laravel for new messages.
const CHECK_EVERY_MS = 5000

type Props = {
  conversationId: number
  // Called when messages are sent or arrive, so the chat list can update.
  onActivity: () => void
}

// Adds new messages to the list. A message can come back twice (from sending
// and from the regular check at the same moment), so ones we have are skipped.
function addNewMessages(current: Message[], fresh: Message[]): Message[] {
  const known = new Set(current.map((message) => message.id))

  return [...current, ...fresh.filter((message) => !known.has(message.id))]
}

// One open chat: the item at the top, the messages, and the box to write in.
export default function ChatThread({ conversationId, onActivity }: Props) {
  const { t } = useTranslation()

  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [readUpTo, setReadUpTo] = useState<number | null>(null)
  const [text, setText] = useState('')
  // The photo picked for the next message, with a temporary address for the preview.
  const [photo, setPhoto] = useState<{ file: File; preview: string } | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  const lastMessageId = useRef(0)
  const messageList = useRef<HTMLDivElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  // Load the chat, then check for new messages every few seconds while it is open.
  useEffect(() => {
    let stopped = false

    api
      .get(`/conversations/${conversationId}`)
      .then((response) => !stopped && setConversation(response.data.data))
      .catch((failure) => {
        if (!stopped) {
          setNotFound(true)
          setError(errorMessage(failure))
        }
      })

    async function checkForNewMessages() {
      try {
        const response = await api.get(`/conversations/${conversationId}/messages`, {
          params: { after: lastMessageId.current || undefined },
        })

        if (stopped) {
          return
        }

        const fresh: Message[] = response.data.data
        setReadUpTo(response.data.meta.read_up_to)

        if (fresh.length > 0) {
          lastMessageId.current = Math.max(lastMessageId.current, ...fresh.map((message) => message.id))
          setMessages((current) => addNewMessages(current, fresh))
          onActivity()
        }
      } catch {
        // No internet for a moment. The next check will try again.
      }
    }

    checkForNewMessages()
    const timer = window.setInterval(checkForNewMessages, CHECK_EVERY_MS)

    return () => {
      stopped = true
      window.clearInterval(timer)
    }
  }, [conversationId, onActivity])

  // Keep the newest message in view. Photos call this again once they have loaded,
  // because they make the list taller.
  function scrollToNewest() {
    if (messageList.current) {
      messageList.current.scrollTop = messageList.current.scrollHeight
    }
  }

  useEffect(scrollToNewest, [messages.length])

  // Phone photos are made smaller first, so they upload fast and lose hidden details like GPS.
  async function handlePhotoChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''

    if (!file) {
      return
    }

    setError('')

    try {
      const smaller = await shrinkPhoto(file)
      removePhoto()
      setPhoto({ file: smaller, preview: URL.createObjectURL(smaller) })
    } catch {
      setError(t('chat.photoFailed'))
    }
  }

  // Frees the preview's temporary address.
  function removePhoto() {
    if (photo) {
      URL.revokeObjectURL(photo.preview)
    }

    setPhoto(null)
  }

  async function handleSend(event?: FormEvent) {
    event?.preventDefault()

    const body = text.trim()

    if ((!body && !photo) || sending) {
      return
    }

    setSending(true)
    setError('')

    // A photo has to be sent as a form upload. Text alone is sent as plain JSON.
    let data: FormData | { body: string } = { body }

    if (photo) {
      data = new FormData()
      data.append('photo', photo.file)

      if (body) {
        data.append('body', body)
      }
    }

    try {
      const response = await api.post(`/conversations/${conversationId}/messages`, data)
      const sent: Message = response.data.data

      lastMessageId.current = Math.max(lastMessageId.current, sent.id)
      setMessages((current) => addNewMessages(current, [sent]))
      setText('')
      removePhoto()
      onActivity()
    } catch (failure) {
      const errors = fieldErrors(failure)
      setError(errors.photo ?? errors.body ?? errorMessage(failure))
    } finally {
      setSending(false)
    }
  }

  // Enter sends the message. Shift + Enter starts a new line.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  if (notFound) {
    return (
      <div className="flex-1 flex items-center justify-center p-space-lg">
        <p className="font-body-md text-body-md text-on-surface-variant">{t('chat.notFound')}</p>
      </div>
    )
  }

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center p-space-lg">
        <p className="font-body-md text-body-md text-on-surface-variant">{t('common.loading')}</p>
      </div>
    )
  }

  const { listing } = conversation
  const isLive = listing.status === 'approved'

  // "Seen" goes only under the newest message I sent that the other person has read.
  const lastSeenId = messages
    .filter((message) => message.is_mine && readUpTo !== null && message.id <= readUpTo)
    .map((message) => message.id)
    .pop()

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0">
      {/* The item this chat is about, and who it is with. */}
      <div className="flex items-center gap-space-md p-space-md border-b border-surface-variant">
        <Link
          to="/messages"
          aria-label={t('chat.back')}
          className="md:hidden flex items-center text-on-surface-variant hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-[22px]">arrow_back</span>
        </Link>

        <div className="w-12 h-12 shrink-0 rounded overflow-hidden bg-surface-container-low flex items-center justify-center">
          {listing.cover_image_url ? (
            <img src={listing.cover_image_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="material-symbols-outlined text-outline">image</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          {/* Sold or hidden items have no public page any more, so no link then. */}
          {isLive ? (
            <Link
              to={`/listings/${listing.id}`}
              className="font-body-md text-body-md text-on-surface font-medium hover:underline truncate block"
            >
              {listing.title}
            </Link>
          ) : (
            <span className="font-body-md text-body-md text-on-surface font-medium truncate block">{listing.title}</span>
          )}

          <span className="font-body-sm text-body-sm text-on-surface-variant flex flex-wrap items-center gap-x-space-sm">
            <span>
              {formatPrice(listing.price)} {t('common.currency')}
            </span>
            <span>
              {conversation.my_role === 'buyer' ? t('chat.buying') : t('chat.selling')}, {conversation.other_person.name}
            </span>
          </span>
        </div>

        {!isLive && (
          <span className="shrink-0 font-label-caps text-label-caps uppercase tracking-wider px-space-sm py-1 rounded bg-surface-container-low text-on-surface-variant">
            {listing.status === 'sold' ? t('chat.sold') : t('chat.unavailable')}
          </span>
        )}
      </div>

      <ChatSaleBar
        conversation={conversation}
        onChange={(updated) => {
          setConversation(updated)
          onActivity()
        }}
      />

      {/* The messages, oldest at the top. */}
      <div ref={messageList} className="flex-1 overflow-y-auto p-space-md space-y-space-sm">
        {messages.length === 0 && (
          <p className="font-body-sm text-body-sm text-on-surface-variant text-center py-space-lg">{t('chat.noMessages')}</p>
        )}

        {messages.map((message) => (
          <div key={message.id} className={`flex flex-col ${message.is_mine ? 'items-end' : 'items-start'}`}>
            <div
              className={`max-w-[80%] rounded-lg px-space-md py-space-sm ${
                message.is_mine ? 'bg-primary-container text-on-primary' : 'bg-surface-container-low text-on-surface'
              }`}
            >
              {/* Opens the full photo in a new tab. */}
              {message.photo_url && (
                <a href={message.photo_url} target="_blank" rel="noreferrer" aria-label={t('chat.openPhoto')}>
                  <img
                    src={message.photo_url}
                    alt={t('chat.photo')}
                    onLoad={() => scrollToNewest()}
                    className="rounded max-h-64 w-auto mb-1"
                  />
                </a>
              )}

              {/* Keep the writer's own line breaks. */}
              {message.body && (
                <p className="font-body-md text-body-md whitespace-pre-line break-words">{message.body}</p>
              )}
              <span className="block text-[11px] mt-1 opacity-75 text-right">{formatMessageTime(message.created_at)}</span>
            </div>

            {message.id === lastSeenId && (
              <span className="font-body-sm text-[11px] text-outline mt-1">{t('chat.seen')}</span>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleSend} className="border-t border-surface-variant p-space-md">
        <p className="font-body-sm text-[12px] text-outline mb-space-xs">{t('chat.safety')}</p>

        {/* The picked photo, before it is sent. */}
        {photo && (
          <div className="relative inline-block mb-space-sm">
            <img src={photo.preview} alt="" className="h-20 w-20 object-cover rounded" />
            <button
              type="button"
              onClick={removePhoto}
              aria-label={t('chat.removePhoto')}
              title={t('chat.removePhoto')}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-on-surface text-background flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          </div>
        )}

        <div className="flex items-end gap-space-sm">
          <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChosen} hidden />
          <button
            type="button"
            onClick={() => photoInput.current?.click()}
            disabled={sending}
            aria-label={t('chat.addPhoto')}
            title={t('chat.addPhoto')}
            className="h-12 w-12 shrink-0 flex items-center justify-center rounded border border-outline-variant text-on-surface-variant hover:text-on-surface hover:border-on-surface transition-colors disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[22px]">photo_camera</span>
          </button>

          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={2000}
            placeholder={t('chat.placeholder')}
            aria-label={t('chat.placeholder')}
            className="flex-1 min-w-0 resize-none bg-surface-container-lowest border border-surface-variant rounded px-space-md py-space-sm font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container"
          />
          <button
            type="submit"
            disabled={sending || (text.trim() === '' && !photo)}
            className="inline-flex items-center gap-space-xs bg-primary-container text-on-primary font-label-md text-label-md px-space-md py-3 rounded hover:bg-primary transition-colors disabled:opacity-60 disabled:hover:bg-primary-container"
          >
            <span className="material-symbols-outlined text-[18px]">send</span>
            {t('chat.send')}
          </button>
        </div>

        {error ? (
          <p className="font-body-sm text-body-sm text-error mt-space-xs">{error}</p>
        ) : (
          <p className="hidden md:block font-body-sm text-[12px] text-outline mt-space-xs">{t('chat.sendHint')}</p>
        )}
      </form>
    </div>
  )
}
