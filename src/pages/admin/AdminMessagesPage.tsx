import { useCallback, useEffect, useState } from 'react';
import { MailCheck, MailOpen, Trash2 } from 'lucide-react';
import { formatShortDate, type ContactMessageRecord } from '../../../shared/types.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { api, extractApiError } from '../../services/api.ts';

export function AdminMessagesPage() {
  const { clearLiveMessageCount } = useAuth();
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMessages = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get<{ messages: ContactMessageRecord[] }>('/admin/messages');
      setMessages(data.messages);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load contact messages.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    clearLiveMessageCount();
    loadMessages();
  }, [clearLiveMessageCount, loadMessages]);

  async function toggleRead(msg: ContactMessageRecord) {
    try {
      const { data } = await api.patch<{ message: ContactMessageRecord }>(
        `/admin/messages/${msg._id}/read`,
        { isRead: !msg.isRead }
      );
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? data.message : m)));
    } catch (err) {
      setError(extractApiError(err, 'Failed to update message.'));
    }
  }

  async function handleDelete(id: string) {
    try {
      await api.delete(`/admin/messages/${id}`);
      setMessages((prev) => prev.filter((m) => m._id !== id));
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete message.'));
    }
  }

  const visibleMessages = filter === 'unread' ? messages.filter((m) => !m.isRead) : messages;
  const unreadCount = messages.filter((m) => !m.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            Contact Messages
          </h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            Public inquiries, camp requests, and donor profile update requests.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-zinc-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              filter === 'all' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'
            }`}
          >
            All ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              filter === 'unread' ? 'bg-white text-zinc-950 shadow-xs' : 'text-zinc-600'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          Loading messages...
        </div>
      ) : visibleMessages.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center text-sm text-zinc-500">
          {filter === 'unread' ? 'All contact messages have been read.' : 'No contact messages yet.'}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleMessages.map((msg) => (
            <article
              key={msg._id}
              className={`bg-white border rounded-xl p-5 space-y-3 ${
                msg.isRead ? 'border-zinc-200' : 'border-red-300'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-zinc-950">
                    {msg.subject}
                  </h2>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    {msg.name} ·{' '}
                    <a href={`mailto:${msg.email}`} className="underline hover:text-red-700">
                      {msg.email}
                    </a>{' '}
                    · <span className="font-mono">{formatShortDate(msg.createdAt)}</span>
                    {!msg.isRead ? ' · Unread' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleRead(msg)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors whitespace-nowrap"
                  >
                    {msg.isRead ? (
                      <>
                        <MailOpen className="w-3.5 h-3.5" />
                        Mark Unread
                      </>
                    ) : (
                      <>
                        <MailCheck className="w-3.5 h-3.5" />
                        Mark Read
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(msg._id)}
                    aria-label={`Delete message from ${msg.name}`}
                    className="p-1.5 text-zinc-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-sm text-zinc-700 leading-relaxed whitespace-pre-wrap">
                {msg.message}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
