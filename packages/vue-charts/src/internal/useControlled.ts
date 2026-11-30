import { computed, ref, type Ref } from "vue";

/**
 * A `v-model` that also works unbound: the parent's value when it passes one,
 * otherwise one held here, seeded from `default*`. Either way every change is
 * emitted, so `v-model` and `@update:…` listeners both hear it.
 */
export function useControlled<T>(
  controlled: () => T | undefined,
  initial: T,
  emit: (value: T) => void,
): [Ref<T>, (next: T) => void] {
  const own = ref(initial) as Ref<T>;
  const value = computed(() => controlled() ?? own.value);
  return [
    value as Ref<T>,
    (next: T) => {
      if (controlled() === undefined) own.value = next;
      emit(next);
    },
  ];
}
