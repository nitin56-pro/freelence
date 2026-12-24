import { useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { AuthContext } from '../context/AuthContextValue';
import api from '../utils/api';
import Button from '../components/Button';

const Messages = () => {
  const { user } = useContext(AuthContext);
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [socket] = useState(() => io(window.location.hostname === 'localhost' ? 'http://localhost:5000' : window.location.origin, {
    withCredentials: true
  }));
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/messages/conversations')
      .then((response) => {
        if (active) setConversations(response.data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load conversations');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    socket.on('connect_error', () => setError('Real-time connection unavailable'));
    return () => socket.close();
  }, [socket]);

  useEffect(() => {
    if (!selected || !socket) return;
    let active = true;
    api.get(`/messages/conversations/${selected._id}/messages`)
      .then((response) => {
        if (active) setMessages(response.data);
      });
    socket.emit('conversation:join', selected._id);
    const handleMessage = (message) => {
      if (message.conversation === selected._id) {
        setMessages((current) => [...current, message]);
      }
    };
    socket.on('message:new', handleMessage);
    return () => {
      active = false;
      socket.off('message:new', handleMessage);
    };
  }, [selected, socket]);

  const sendMessage = (event) => {
    event.preventDefault();
    if (!selected || !body.trim() || !socket) return;
    socket.emit('message:send', { conversationId: selected._id, body }, (result) => {
      if (result?.error) {
        setError(result.error);
      } else {
        setBody('');
      }
    });
  };

  return (
    <div className="app-muted min-h-screen py-8">
      <div className="mx-auto max-w-6xl px-4">
        <h1 className="text-3xl font-extrabold">Messages</h1>
        {error && <p className="mt-3 text-sm text-[var(--color-danger)]" role="alert">{error}</p>}
        <div className="mt-6 grid min-h-[620px] overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] md:grid-cols-[280px_1fr]">
          <aside className="border-b border-[var(--color-border)] p-3 md:border-b-0 md:border-r">
            {conversations.length === 0 ? (
              <p className="p-4 text-sm text-muted-market">No conversations yet.</p>
            ) : conversations.map((conversation) => {
              const counterpart = conversation.participants?.find((participant) => participant._id !== user?._id);
              return (
                <button
                  key={conversation._id}
                  type="button"
                  onClick={() => setSelected(conversation)}
                  className={`w-full rounded-xl p-3 text-left ${selected?._id === conversation._id ? 'bg-[var(--color-primary-soft)]' : 'hover:bg-[var(--color-surface-muted)]'}`}
                >
                  <p className="text-sm font-bold">{counterpart?.name || 'Conversation'}</p>
                  {conversation.project?.title && <p className="mt-1 text-xs text-muted-market">{conversation.project.title}</p>}
                </button>
              );
            })}
          </aside>
          <section className="flex min-h-[480px] flex-col">
            {selected ? (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto p-5">
                  {messages.map((message) => (
                    <div key={message._id} className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${message.sender?._id === user?._id ? 'ml-auto bg-[var(--color-primary)] text-white' : 'bg-[var(--color-surface-muted)]'}`}>
                      {message.body}
                    </div>
                  ))}
                </div>
                <form onSubmit={sendMessage} className="flex gap-3 border-t border-[var(--color-border)] p-4">
                  <input
                    value={body}
                    maxLength={5000}
                    onChange={(event) => setBody(event.target.value)}
                    className="app-input"
                    placeholder="Write a message"
                  />
                  <Button type="submit" size="lg" disabled={!body.trim()}>Send</Button>
                </form>
              </>
            ) : (
              <div className="m-auto max-w-sm p-8 text-center text-sm text-muted-market">
                Select a conversation to view messages.
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Messages;
