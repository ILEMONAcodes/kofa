"use client";

import { useEffect } from "react";

const awaitingEntrance = "[data-enter-on-view]:not([data-entered])";

export function ViewportEntrances() {
  useEffect(() => {
    const content = document.getElementById("app-content");
    if (!content || !("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-entered", "");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "0px 0px 12px", threshold: 0.08 });

    content.querySelectorAll(awaitingEntrance).forEach((element) => observer.observe(element));
    const changes = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.removedNodes) {
          if (!(node instanceof Element)) continue;
          observer.unobserve(node);
          node.querySelectorAll(awaitingEntrance).forEach((element) => observer.unobserve(element));
        }
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(awaitingEntrance)) observer.observe(node);
          node.querySelectorAll(awaitingEntrance).forEach((element) => observer.observe(element));
        }
      }
    });
    changes.observe(content, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      changes.disconnect();
    };
  }, []);

  return null;
}
