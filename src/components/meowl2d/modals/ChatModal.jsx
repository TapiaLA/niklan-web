import { useState } from 'react';
import { QUICK_CHAT_PRESETS } from '../meowlUiUtils';

/**
 * Vista previa del Chat de la Plaza (Alpha 0.2) con probador de burbuja local.
 */
const ChatModal = ({ onSendBubble, onClose }) => {
  const [draft, setDraft] = useState('');

  const handleSend = (textToSend) => {
    const clean = String(textToSend || '').trim();
    if (!clean) return;
    onSendBubble(clean);
    setDraft('');
  };

  return (
    <>
      <header className="flex items-start justify-between gap-2 pb-2.5 border-b border-portal-border">
        <div>
          <span className="font-portal-mono text-[10px] uppercase text-portal-accent">
            Social · Vista Previa
          </span>
          <h2 className="font-display text-lg font-bold text-portal-text">Chat de la Plaza</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar chat"
          className="w-8 h-8 rounded-lg bg-portal-inner border border-portal-inner-border text-portal-muted hover:text-portal-text flex items-center justify-center shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      </header>

      <div className="bg-portal-inner border border-portal-inner-border rounded-xl p-3 text-xs text-portal-muted flex items-center justify-between gap-2">
        <span>Chat multijugador en tiempo real</span>
        <span className="font-portal-mono text-[10px] uppercase px-2 py-0.5 rounded-full bg-portal-surface border border-portal-border text-portal-accent shrink-0">
          Próximamente Alpha 0.2
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-portal-mono text-[10px] uppercase text-portal-muted">
          Probar burbuja local sobre tu personaje
        </span>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_CHAT_PRESETS.map((msg) => (
            <button
              key={msg}
              type="button"
              onClick={() => handleSend(msg)}
              className="px-2.5 py-1.5 rounded-lg bg-portal-inner border border-portal-inner-border hover:border-portal-accent text-xs text-portal-text transition-colors"
            >
              {msg}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(draft);
          }}
          className="flex items-center gap-2 pt-1"
        >
          <input
            type="text"
            maxLength={36}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escribe una burbuja local..."
            className="flex-1 min-w-0 min-h-[38px] bg-portal-inner border border-portal-inner-border rounded-xl px-3 py-1.5 text-xs text-portal-text placeholder:text-portal-muted focus:outline-none focus:border-portal-accent"
          />
          <button
            type="submit"
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-portal-accent text-portal-on-accent font-display text-xs font-bold shrink-0 hover:opacity-90"
          >
            Decir
          </button>
        </form>
      </div>
    </>
  );
};

export default ChatModal;
