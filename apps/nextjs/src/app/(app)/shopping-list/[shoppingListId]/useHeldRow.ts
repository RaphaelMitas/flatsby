import type { MouseEvent } from "react";
import { useLayoutEffect, useRef } from "react";

export function useHeldRow(search: string | null) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const roomAbove = useRef(0);
  const held = useRef<{ row: Element; top: number }>(null);
  const lastSearch = useRef(search);
  const listTop = useRef(0);

  const measure = () => {
    if (held.current)
      held.current.top = held.current.row.getBoundingClientRect().top;
  };

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    if (search !== lastSearch.current) {
      lastSearch.current = search;
      scroller.scrollTop = search === null ? listTop.current : 0;
    }
    if (!held.current?.row.isConnected) return;
    const moved =
      held.current.row.getBoundingClientRect().top - held.current.top;
    const scrollTop = scroller.scrollTop + moved;
    if (scrollTop < 0) {
      roomAbove.current -= scrollTop;
      content.style.paddingTop = `${roomAbove.current}px`;
    } else if (scrollTop > scroller.scrollHeight - scroller.clientHeight) {
      content.style.paddingBottom = `${scroller.clientHeight}px`;
    }
    scroller.scrollTop = scrollTop;
  });

  return {
    contentRef,
    scrollerProps: {
      ref: scrollerRef,
      style: { overflowAnchor: "none" },
      onScroll: measure,
      onClickCapture: ({ target }: MouseEvent) => {
        const row = target instanceof Element && target.closest("[data-row]");
        held.current = row ? { row, top: 0 } : null;
        measure();
      },
    } as const,
    letGo: () => {
      if (lastSearch.current === null && scrollerRef.current)
        listTop.current = scrollerRef.current.scrollTop - roomAbove.current;
      held.current = null;
      roomAbove.current = 0;
      contentRef.current?.removeAttribute("style");
    },
  };
}
