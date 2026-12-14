import { onMounted, ref, watch, type Ref } from "vue";

/**
 * The words a block's polite live region holds: empty on the first render, so
 * a server render and the first client render agree and nothing is said on
 * load, then `message()` each time `key()` changes after mount. `key` stands
 * for what changed (the filter chosen, the range shown, a caller's status
 * line); `message` is read when it does. React's blocks share the same piece
 * (internal/announce.ts, `useAnnouncement`).
 */
export function useAnnouncement(key: () => unknown, message: () => string): Ref<string> {
  const announcement = ref("");
  let last: unknown = key();
  onMounted(() => {
    // A change between setup and mount (none on the server) still counts.
    watch(
      key,
      (next) => {
        if (Object.is(last, next)) return;
        last = next;
        announcement.value = message();
      },
      { immediate: true, flush: "post" },
    );
  });
  return announcement;
}
