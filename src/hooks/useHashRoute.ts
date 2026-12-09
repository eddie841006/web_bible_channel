import { useCallback, useEffect, useState } from 'react';
import type { RouteState } from '../types';

function parseHash(hash: string): RouteState {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { view: 'home' };

  const [pathPart, queryPart] = clean.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');

  switch (segments[0]) {
    case 'bible':
      return { view: 'bible' };
    case 'book':
      if (segments[1]) {
        const ch = params.get('ch');
        return {
          view: 'book',
          bookId: segments[1].toUpperCase(),
          highlightChapter: ch ? parseInt(ch, 10) : undefined,
        };
      }
      return { view: 'bible' };
    case 'watch':
      if (segments[1]) {
        return { view: 'watch', videoId: decodeURIComponent(segments[1]) };
      }
      return { view: 'home' };
    case 'topics':
      return { view: 'topics', topicId: segments[1] ? decodeURIComponent(segments[1]) : undefined };
    case 'channels':
      return { view: 'channels' };
    case 'search':
      return { view: 'search', query: params.get('q') || '' };
    default:
      return { view: 'home' };
  }
}

export function routeToHash(route: RouteState): string {
  switch (route.view) {
    case 'home':
      return '#/';
    case 'bible':
      return '#/bible';
    case 'book':
      return route.highlightChapter
        ? `#/book/${route.bookId}?ch=${route.highlightChapter}`
        : `#/book/${route.bookId}`;
    case 'watch':
      return `#/watch/${encodeURIComponent(route.videoId)}`;
    case 'topics':
      return route.topicId ? `#/topics/${encodeURIComponent(route.topicId)}` : '#/topics';
    case 'channels':
      return '#/channels';
    case 'search':
      return `#/search?q=${encodeURIComponent(route.query)}`;
  }
}

export function useHashRoute() {
  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: RouteState) => {
    const hash = routeToHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      setRoute(next);
    }
  }, []);

  return { route, navigate };
}
