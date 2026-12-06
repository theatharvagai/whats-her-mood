import React, { useRef, useState } from 'react';
import { LogOut, Download, Upload, Plus } from 'lucide-react';
import { signOutUser, legacyRecords, clearLegacy, newId } from '../lib/store';
import { go } from '../lib/useHashRoute';
import { summarize } from '../lib/summary';
import ProfileEditor from './ProfileEditor';

function ProfileCard({ profile }) {
  const s = summarize(profile);
  const phase = s.info?.phase;
  return (
    <button className={`clay-card profile-card ${s.info?.colorClass || 'bg-grey'}`} onClick={() => go(`/p/${profile.id}`)}>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <div className={`avatar bg-${profile.color || 'pink'}`}>{profile.emoji || '🌸'}</div>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ margin: 0, fontSize: 24, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name}</h3>
          {phase && phase !== 'Unknown' && (
            <span className="small bold">{s.info.emoji} {phase}{s.pred?.cycleDay ? ` · cycle day ${s.pred.cycleDay}` : ''}</span>
          )}
        </div>
      </div>
      <div>
        <div className="bold" style={{ fontSize: 18 }}>{s.headline}</div>
        <div className="small" style={{ color: '#555' }}>{s.detail}</div>
      </div>
      {s.info?.tendencies?.length > 0 && (
        <div className="row" style={{ gap: 6 }}>
          {s.info.tendencies.map((t) => <span key={t} className="chip small">{t}</span>)}
        </div>
      )}
    </button>
  );
}

export default function Home({ user, profiles, onSave, notify, isCloud }) {
  const [creating, setCreating] = useState(false);
  const fileRef = useRef();
  const legacy = legacyRecords();

  const create = async (data) => {
    const id = await onSave({ ...data, periods: [], moods: {} }, `${data.name}'s profile created`);
    setCreating(false);
    if (id) go(`/p/${id}`);
  };

  const importLegacy = async () => {
    const periods = legacy.map((r) => ({ id: String(r.id || newId()), start: r.start, end: r.end || null }));
    const id = await onSave({ name: 'Her', emoji: '🌸', color: 'pink', periods, moods: {} }, 'Old data imported');
    if (id) { clearLegacy(); go(`/p/${id}`); }
  };

  const exportAll = () => {
    const blob = new Blob([JSON.stringify({ app: 'whats-her-mood', version: 2, exportedAt: new Date().toISOString(), profiles }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `whats-her-mood-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data?.profiles) ? data.profiles : [];
      if (!list.length) throw new Error('No profiles in that file');
      const existing = new Set(profiles.map((p) => p.id));
      for (const p of list) {
        const id = p.id && !existing.has(p.id) ? p.id : newId();
        await onSave({ ...p, id, periods: p.periods || [], moods: p.moods || {} });
      }
      notify(`Imported ${list.length} profile${list.length > 1 ? 's' : ''}`);
    } catch (err) {
      notify('Import failed: ' + err.message);
    }
  };

  return (
    <div className="page">
      <header className="topbar">
        <h1 className="brand">🌸 What's Her Mood?<small>{isCloud ? `Signed in as ${user.email || user.displayName}` : 'Local mode · data stays on this device'}</small></h1>
        {isCloud && (
          <button className="clay-button sm" onClick={signOutUser} title="Sign out"><LogOut size={16} /><span className="hide-mobile">Sign out</span></button>
        )}
      </header>

      {legacy && (
        <div className="clay-card bg-yellow row justify-between">
          <div>
            <h4 style={{ fontSize: 18 }}>Found {legacy.length} periods from the old version</h4>
            <p className="small" style={{ color: '#555' }}>Move them into a profile so they're saved with the new version.</p>
          </div>
          <button className="clay-button sm" onClick={importLegacy}>Import</button>
        </div>
      )}

      <section className="stack">
        <h2 style={{ fontSize: 28, margin: 0 }}>Profiles</h2>
        <div className="profile-grid">
          {profiles.map((p) => <ProfileCard key={p.id} profile={p} />)}
          <button className="clay-card add-card" onClick={() => setCreating(true)}><Plus size={22} /> Add profile</button>
        </div>
      </section>

      <section className="clay-card stack" style={{ gap: 12 }}>
        <h3 style={{ margin: 0 }}>Backup</h3>
        <p className="small">Download everything as a file, or restore from one. Handy to keep a copy just in case.</p>
        <div className="row">
          <button className="clay-button sm" onClick={exportAll} disabled={!profiles.length}><Download size={16} /> Export</button>
          <button className="clay-button sm" onClick={() => fileRef.current.click()}><Upload size={16} /> Import</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={importFile} />
        </div>
      </section>

      <p className="small text-center">Predictions are estimates from logged dates and cannot confirm ovulation. Not for birth control.</p>

      {creating && <ProfileEditor onSubmit={create} onClose={() => setCreating(false)} />}
    </div>
  );
}
