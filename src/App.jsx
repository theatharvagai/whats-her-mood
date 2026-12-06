import React, { useEffect, useState, useCallback, useRef } from 'react';
import { onUser, onProfiles, saveProfile, deleteProfile, isCloud } from './lib/store';
import { useHashRoute, go } from './lib/useHashRoute';
import Login from './components/Login';
import Home from './components/Home';
import ProfileView from './components/ProfileView';
import './index.css';

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = loading
  const [data, setData] = useState({ uid: null, list: null });
  const [toast, setToast] = useState('');
  const toastTimer = useRef();
  const route = useHashRoute();

  const notify = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => onUser(setUser), []);

  useEffect(() => {
    if (!user) return;
    const uid = user.uid;
    return onProfiles(uid, (list) => setData({ uid, list }), (e) => notify('Could not load data: ' + e.message));
  }, [user, notify]);

  const profiles = user && data.uid === user.uid ? data.list : null;

  const save = useCallback(async (profile, msg) => {
    try {
      const id = await saveProfile(user.uid, profile);
      if (msg) notify(msg);
      return id;
    } catch (e) {
      notify('Save failed: ' + e.message);
    }
  }, [user, notify]);

  const remove = useCallback(async (id) => {
    await deleteProfile(user.uid, id);
    go('/');
    notify('Profile deleted');
  }, [user, notify]);

  let content;
  if (user === undefined || (user && profiles === null)) {
    content = <div className="page"><p className="text-center" style={{ marginTop: '30vh' }}>Loading… 🌸</p></div>;
  } else if (!user) {
    content = <Login />;
  } else if (route.page === 'profile') {
    const profile = profiles.find((p) => p.id === route.id);
    content = profile
      ? <ProfileView profile={profile} onSave={save} onDelete={remove} notify={notify} />
      : <div className="page"><p className="text-center">Profile not found. <a href="#/">Go home</a></p></div>;
  } else {
    content = <Home user={user} profiles={profiles} onSave={save} notify={notify} isCloud={isCloud} />;
  }

  return (
    <>
      {content}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
