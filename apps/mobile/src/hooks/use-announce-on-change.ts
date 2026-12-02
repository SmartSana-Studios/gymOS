import { useEffect, useRef } from 'react';

import { announce } from '@/lib/a11y';
import { announcementOnChange } from '@/lib/profileLayout';

/** Story 36.2 (UX-DR158): says `message` to a screen reader once when `key` changes after the screen was first drawn (Profile passes the language and its title, so a
 * language switch re-announces the title). The first render says nothing; the rule is the pure `announcementOnChange`. */
export function useAnnounceOnChange(key: string, message: string): void {
  const previous = useRef(key);
  useEffect(() => {
    const text = announcementOnChange(previous.current, key, message);
    previous.current = key;
    if (text) announce(text);
  }, [key, message]);
}
