"use client";

import { useMemo, useState } from "react";
import Accordion from "@/components/ui/Accordion";
import Button from "@/components/ui/Button";
import type { FaqCategory } from "@/content/faq";
import type { Question } from "@/lib/site/types";
import styles from "@/components/secondary/secondary.module.css";

export default function FaqExplorer({ faq }: { faq: Question[] }) {
  const categories = [...new Set(faq.map((item) => item.category))];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FaqCategory | "all">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faq.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!q) return true;
      return `${item.question} ${item.answer}`.toLowerCase().includes(q);
    });
  }, [faq, query, category]);

  const accordionItems = filtered.map((item, index) => ({
    id: `faq-${item.category}-${index}`,
    title: item.question,
    content: <p style={{ margin: 0 }}>{item.answer}</p>,
  }));

  return (
    <section className={styles.faqBody}>
      <div className="container">
        <div className={styles.faqChips} role="group" aria-label="Filter FAQs by category">
          <button type="button" className={`${styles.faqChip} ${category === "all" ? styles.selected : ""}`} onClick={() => setCategory("all")}>
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${styles.faqChip} ${category === cat ? styles.selected : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={styles.faqLayout}>
          <aside className={styles.faqAside}>
            <h3>Ask us directly</h3>
            <p>
              Send us your question on WhatsApp or through the contact page, and we&apos;ll reply there.
            </p>
            <Button href="/contact" variant="primary" style={{ marginTop: 10 }}>
              Ask the team ↗
            </Button>
          </aside>

          <div className={styles.faqMain}>
            <label
              htmlFor="faq-query"
              style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}
            >
              Search FAQs
            </label>
            <div className={styles.faqSearch}>
              <span aria-hidden="true">⌕</span>
              <input
                id="faq-query"
                type="search"
                placeholder="Try “alone”, “refund” or “age”"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            {accordionItems.length > 0 ? (
              <Accordion items={accordionItems} />
            ) : (
              <div className={styles.faqEmpty}>No answer found. Try another word, or tap All.</div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
