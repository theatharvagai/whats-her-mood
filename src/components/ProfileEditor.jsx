import React, { useState } from 'react';
import { EMOJIS, COLORS } from '../lib/constants';

export default function ProfileEditor({ initial, onSubmit, onClose, onDelete }) {
  const [name, setName] = useState(initial?.name || '');
  const [emoji, setEmoji] = useState(initial?.emoji || EMOJIS[0]);
  const [color, setColor] = useState(initial?.color || COLORS[0]);
  const [confirmDel, setConfirmDel] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), emoji, color });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="clay-card modal stack" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="row justify-between">
          <h3 style={{ margin: 0 }}>{initial ? 'Edit profile' : 'New profile'}</h3>
          <button type="button" className="clay-button icon sm" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="row" style={{ justifyContent: 'center' }}>
          <div className={`avatar bg-${color}`} style={{ width: 80, height: 80, fontSize: 44 }}>{emoji}</div>
        </div>

        <label className="field">Name
          <input className="clay-input" autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Her name" required />
        </label>

        <div>
          <div className="muted mb-4" style={{ marginBottom: 8 }}>Emoji</div>
          <div className="row" style={{ gap: 8 }}>
            {EMOJIS.map((e) => (
              <button type="button" key={e} className={`chip ${emoji === e ? 'on' : ''}`} style={{ fontSize: 20, padding: '4px 10px' }} onClick={() => setEmoji(e)}>{e}</button>
            ))}
          </div>
        </div>

        <div>
          <div className="muted" style={{ marginBottom: 8 }}>Card colour</div>
          <div className="row" style={{ gap: 10 }}>
            {COLORS.map((c) => (
              <button type="button" key={c} aria-label={c} onClick={() => setColor(c)} className={`avatar bg-${c}`}
                      style={{ width: 38, height: 38, border: color === c ? '3px solid #333' : undefined, cursor: 'pointer' }} />
            ))}
          </div>
        </div>

        <button type="submit" className="clay-button bg-pink w-full">{initial ? 'Save' : 'Create profile'}</button>

        {onDelete && (
          confirmDel ? (
            <div className="stack" style={{ gap: 8 }}>
              <p className="small danger text-center">This permanently deletes {initial.name}'s profile and all her logs. It can't be undone.</p>
              <div className="row justify-center">
                <button type="button" className="clay-button sm" onClick={() => setConfirmDel(false)}>Cancel</button>
                <button type="button" className="clay-button sm danger" onClick={onDelete}>Yes, delete</button>
              </div>
            </div>
          ) : (
            <button type="button" className="clay-button sm danger" onClick={() => setConfirmDel(true)}>Delete profile</button>
          )
        )}
      </form>
    </div>
  );
}
