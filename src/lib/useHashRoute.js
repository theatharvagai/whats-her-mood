import { useEffect, useState } from 'react';

/** Tiny hash router: '#/' -> { page: 'home' }, '#/p/<id>' -> { page: 'profile', id }. */
const parse = () => {
  const m = window.location.hash.match(/^#\/p\/([^/]+)/);
  return m ? { page: 'profile', id: decodeURIComponent(m[1]) } : { page: 'home' };
};

export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const on = () => { setRoute(parse()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = (path) => { window.location.hash = path; };
