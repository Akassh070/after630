"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { changeContent, publish, restore, saveContent, type ContentStep } from "@/app/admin/actions";
import type { ContentKind } from "@/lib/admin/stores";
import type { Issue } from "@/lib/content/form";

const PROBLEMS: Record<string, string> = {
  conflict: "This was changed in another tab or on another device. Reload the page to see the latest version.",
  missing: "This isn’t there any more. Go back to the list.",
  slug_locked: "People have booked, so the link can’t change any more. Put the old link back.",
  has_bookings: "People have booked, so this can’t just disappear. Cancel it instead.",
  live: "Take it off the website first.",
  offline: "Not saved. Check your internet; we’ll keep trying.",
};
const AUTOSAVE_MS = 1_200;
const RETRY_MS = 5_000;

export type DraftProps<T> = {
  id: string;
  rev: number;
  draft: T;
  /** Null when it isn't on the website. */
  liveSlug: string | null;
  changed: boolean;
  archived: boolean;
  wasPublished: boolean;
  previewKey: string;
  bookings: { any: number; paid: number; seats: number };
  versions: { id: string; at: string; by: string }[];
};

/** The state of one admin form: saves by itself, then previews, publishes or cancels what was saved. */
export function useDraft<T extends object>(kind: ContentKind, props: DraftProps<T>, listPath: string, check: (value: T) => Issue[]) {
  const { id, previewKey } = props;
  const router = useRouter();
  const [value, setValue] = useState(props.draft);
  const [changed, setChanged] = useState(props.changed);
  const [saved, setSaved] = useState(true);
  const [problem, setProblem] = useState("");
  /** What only the server can know, like a web address that's taken. */
  const [refused, setRefused] = useState<Issue[]>([]);
  /** "Put on website" was pressed while something was missing. */
  const [asked, setAsked] = useState(false);
  const todo = check(value);
  const [busy, setBusy] = useState(false);

  // Saving runs outside React: one save at a time, always with the newest text.
  const latest = useRef(props.draft);
  const rev = useRef(props.rev);
  const dirty = useRef(false);
  const stuck = useRef(false);
  const running = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function saveAll(): Promise<boolean> {
    while (dirty.current && !stuck.current) {
      dirty.current = false;
      const result = await saveContent(kind, id, rev.current, latest.current).catch(() => ({ ok: false, reason: "offline" }) as const);
      if (result.ok) {
        rev.current = result.rev;
        setProblem("");
        continue;
      }
      dirty.current = true;
      setProblem(PROBLEMS[result.reason]);
      if (result.reason === "offline") timer.current = setTimeout(save, RETRY_MS);
      // Saving again can't help until the page is reloaded.
      else if (result.reason !== "slug_locked") stuck.current = true;
      return false;
    }
    setSaved(!dirty.current);
    return !dirty.current;
  }
  function save(): Promise<boolean> {
    clearTimeout(timer.current);
    running.current ??= saveAll().finally(() => { running.current = null; });
    return running.current;
  }

  function set(change: Partial<T>) {
    const next = { ...latest.current, ...change };
    latest.current = next;
    dirty.current = true;
    setValue(next);
    setRefused([]);
    setSaved(false);
    setChanged(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(save, AUTOSAVE_MS);
  }

  useEffect(() => {
    const warn = (leaving: BeforeUnloadEvent) => { if (dirty.current || running.current) leaving.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      // Another admin page was opened: save the last words now.
      if (dirty.current) void save();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only refs are used
  }, []);

  /** Saves first, then does something that needs the saved draft. */
  async function run(action: () => Promise<{ ok: true } | { ok: false; reason: string; issues?: Issue[] }>) {
    setBusy(true);
    setRefused([]);
    try {
      if (!(await save())) return;
      const result = await action();
      if (result.ok) router.refresh();
      else if (result.issues) setRefused(result.issues);
      else setProblem(PROBLEMS[result.reason]);
    } catch {
      setProblem("That didn’t work. Check your internet and try again.");
    } finally {
      setBusy(false);
    }
  }
  return {
    value, set, changed, saved, problem, busy, save, todo,
    issues: asked && todo.length > 0 ? todo : refused,
    step(name: ContentStep, question: string) {
      if (!window.confirm(question)) return;
      run(async () => {
        const result = await changeContent(kind, id, rev.current, name);
        if (result.ok && name === "delete") router.push(listPath);
        return result;
      });
    },
    publishNow(question: string) {
      setAsked(true);
      if (todo.length > 0) return window.scrollTo({ top: 0 });
      if (window.confirm(question)) run(() => publish(kind, id, rev.current));
    },
    restore(versionId: string) {
      if (window.confirm("Put this version back into the form? What’s in the form now is replaced. The website changes only when you tap “Update website”.")) run(() => restore(kind, id, rev.current, versionId));
    },
    async openPreview() {
      // Opened before saving: browsers block windows that open later.
      const tab = window.open("", "_blank");
      const ok = await save();
      if (ok && tab) tab.location.href = `/preview/${previewKey}`;
      else tab?.close();
    },
  };
}
export type Draft<T extends object> = ReturnType<typeof useDraft<T>>;
