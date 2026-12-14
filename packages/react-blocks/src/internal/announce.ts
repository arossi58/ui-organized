import { useEffect, useRef, useState } from "react";

/**
 * The words a block's polite live region holds: empty on the first render,
 * so a server render and the first client render agree and nothing is said
 * on load, then `message` each time `key` changes after it. `key` stands for
 * what changed (the filter chosen, the range shown, a caller's status line);
 * `message` is read when it does.
 */
export function useAnnouncement(key: unknown, message: string): string {
  const [announcement, setAnnouncement] = useState("");
  const last = useRef(key);
  useEffect(() => {
    if (Object.is(last.current, key)) return;
    last.current = key;
    setAnnouncement(message);
  }, [key, message]);
  return announcement;
}
