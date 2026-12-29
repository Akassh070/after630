"use client";

import { createContext, use, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import type { Issue } from "@/lib/content/form";
import styles from "./admin.module.css";

export type StepInfo = {
  id: string; name: string;
  /** One line: what this is, and where people see it. */
  help: string;
  optional?: boolean;
};
type Shared = { steps: StepInfo[]; active: string; todo: Issue[] };
const StepsContext = createContext<Shared>({ steps: [], active: "", todo: [] });

const onHash = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};
const count = (issues: Issue[], id: string) => issues.filter(({ at }) => at === id).length;

/** A long form, one part at a time. The part that's open is in the address (#when), so links and the Back button work. */
export function Steps({ steps, todo, isNew, children }: { steps: StepInfo[]; todo: Issue[]; isNew: boolean; children: ReactNode }) {
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => "");
  const active = steps.some(({ id }) => id === hash) ? hash : steps[0].id;
  const nav = useRef<HTMLElement>(null);
  const before = useRef(active);
  useEffect(() => {
    // On phones the steps scroll sideways: keep the open one in sight.
    const link = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (link && nav.current) nav.current.scrollLeft = link.offsetLeft - 16;
    if (before.current === active) return;
    before.current = active;
    window.scrollTo({ top: 0 });
    document.getElementById(`${active}-title`)?.focus({ preventScroll: true });
  }, [active]);
  return (
    <StepsContext value={{ steps, active, todo }}>
      <div className={styles.steps}>
        <nav ref={nav} aria-label="Parts of the form">
          {steps.map(({ id, name, optional }, index) => {
            const left = count(todo, id);
            return (
              <a key={id} href={`#${id}`} aria-current={id === active ? "step" : undefined}>
                <i aria-hidden="true" className={left > 0 ? styles.warn : isNew && !optional ? styles.good : undefined}>{left > 0 ? "!" : isNew && !optional ? "✓" : index + 1}</i>
                <span>{name}{(left > 0 || (isNew && optional)) && <small>{left > 0 ? `${left} to do` : "If you want"}</small>}</span>
              </a>
            );
          })}
        </nav>
        <div>{children}</div>
      </div>
    </StepsContext>
  );
}

/** One part. The others stay in the page, hidden, so nothing typed is lost. */
export function Step({ id, children }: { id: string; children: ReactNode }) {
  const { steps, active, todo } = use(StepsContext);
  const index = steps.findIndex((step) => step.id === id);
  if (index < 0) return null;
  const { name, help } = steps[index];
  const [last, next] = [steps[index - 1], steps[index + 1]];
  const mine = todo.filter(({ at }) => at === id);
  return (
    <section id={id} hidden={id !== active} className={styles.step} aria-labelledby={`${id}-title`}>
      <div className={styles.box}>
        <div>
          <h2 id={`${id}-title`} tabIndex={-1}>{name}</h2>
          <p className={styles.hint}>{help}</p>
        </div>
        {mine.length > 0 && <div className={styles.todo}>
          <strong>Still to do here</strong>
          <ul>{mine.map(({ text }) => <li key={text}>{text}</li>)}</ul>
        </div>}
        {children}
      </div>
      <div className={styles.stepEnds}>
        {last ? <a href={`#${last.id}`}>← {last.name}</a> : <span />}
        {next && <a href={`#${next.id}`} className={styles.next}>Next: {next.name} →</a>}
      </div>
    </section>
  );
}

/** Fields most people never need. Opens by itself when something inside has to be fixed. */
export const Extra = ({ title = "More options", open, children }: { title?: string; open?: boolean; children: ReactNode }) => (
  <details className={styles.extra} open={open}><summary>{title}</summary><div>{children}</div></details>
);
