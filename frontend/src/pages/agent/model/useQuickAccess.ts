import { useCallback, useEffect, useMemo, useState } from "react";
import { AGENT_SECTIONS, DEFAULT_QUICK_ACCESS, sectionById } from "./sections";
import type { AgentSection } from "./sections";

const storageKey = (userId: number) => `liberasen_agent_quick_access_${userId}`;
export const NAV_CHANGED_EVENT = "liberasen:agent-nav-changed";

const sanitize = (ids: unknown): string[] => {
  if (!Array.isArray(ids)) return [...DEFAULT_QUICK_ACCESS];
  const valid = ids.filter(
    (id): id is string => typeof id === "string" && sectionById(id) !== undefined,
  );
  const unique = [...new Set(valid)];
  return unique.length > 0 ? unique : [...DEFAULT_QUICK_ACCESS];
};

const readStored = (userId: number): string[] => {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? sanitize(JSON.parse(raw)) : [...DEFAULT_QUICK_ACCESS];
  } catch {
    return [...DEFAULT_QUICK_ACCESS];
  }
};

export interface QuickAccessNav {
  quickSections: AgentSection[];
  moreSections: AgentSection[];
  isQuick: (id: string) => boolean;
  addToQuick: (id: string) => void;
  removeFromQuick: (id: string) => void;
  moveQuick: (id: string, direction: -1 | 1) => void;
  reorderQuick: (fromIndex: number, toIndex: number) => void;
  resetToDefault: () => void;
}

export const useQuickAccess = (userId: number | null | undefined): QuickAccessNav => {
  const [quickIds, setQuickIds] = useState<string[]>(() =>
    userId != null ? readStored(userId) : [...DEFAULT_QUICK_ACCESS],
  );

  useEffect(() => {
    setQuickIds(userId != null ? readStored(userId) : [...DEFAULT_QUICK_ACCESS]);
  }, [userId]);

  useEffect(() => {
    const onChanged = () => {
      if (userId != null) setQuickIds(readStored(userId));
    };
    window.addEventListener(NAV_CHANGED_EVENT, onChanged);
    return () => window.removeEventListener(NAV_CHANGED_EVENT, onChanged);
  }, [userId]);

  const persist = useCallback(
    (ids: string[]) => {
      setQuickIds(ids);
      if (userId != null) {
        try {
          localStorage.setItem(storageKey(userId), JSON.stringify(ids));
        } catch {
          // Storage may be unavailable (private mode); prefs stay in memory.
        }
        window.dispatchEvent(new Event(NAV_CHANGED_EVENT));
      }
    },
    [userId],
  );

  const quickSections = useMemo(
    () =>
      quickIds
        .map((id) => sectionById(id))
        .filter((s): s is AgentSection => s !== undefined),
    [quickIds],
  );

  const moreSections = useMemo(() => {
    const quick = new Set(quickIds);
    return AGENT_SECTIONS.filter((s) => !quick.has(s.id));
  }, [quickIds]);

  const addToQuick = useCallback(
    (id: string) => {
      if (quickIds.includes(id)) return;
      persist([...quickIds, id]);
    },
    [quickIds, persist],
  );

  const removeFromQuick = useCallback(
    (id: string) => {
      if (quickIds.length <= 1) return;
      persist(quickIds.filter((q) => q !== id));
    },
    [quickIds, persist],
  );

  const moveQuick = useCallback(
    (id: string, direction: -1 | 1) => {
      const index = quickIds.indexOf(id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= quickIds.length) return;
      const next = [...quickIds];
      [next[index], next[target]] = [next[target], next[index]];
      persist(next);
    },
    [quickIds, persist],
  );

  const reorderQuick = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= quickIds.length ||
        toIndex >= quickIds.length
      ) {
        return;
      }
      const next = [...quickIds];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      persist(next);
    },
    [quickIds, persist],
  );

  const resetToDefault = useCallback(() => persist([...DEFAULT_QUICK_ACCESS]), [persist]);

  return {
    quickSections,
    moreSections,
    isQuick: (id: string) => quickIds.includes(id),
    addToQuick,
    removeFromQuick,
    moveQuick,
    reorderQuick,
    resetToDefault,
  };
};
