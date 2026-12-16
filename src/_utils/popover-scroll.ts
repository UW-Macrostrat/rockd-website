import { useEffect } from "react";

/**
 * Stop a Blueprint popover from throwing the page to the top as it opens.
 *
 * A `Select` focuses its search input as the popover opens, before Popper has
 * positioned it. Until that happens the input sits at the origin of
 * `.bp6-portal`, which is `position: absolute; top: 0` against the document —
 * so the browser scrolls the page up to "reveal" it. The popover is then
 * placed correctly, but the page has already jumped, which on a long form
 * means losing your place every time you open the age list or add a
 * lithology.
 *
 * The real fix is `focus({ preventScroll: true })` where that focus happens,
 * inside the picker components; this restores the position instead. It lands
 * within the same scroll event, so nothing is painted at the wrong offset.
 */
export function usePreservePopoverScroll() {
  useEffect(() => {
    // Where the page was just before whatever is about to open a popover.
    let anchor = window.scrollY;

    const remember = () => {
      anchor = window.scrollY;
    };

    const restore = (event: FocusEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      // Only focus moving *into* a portal — ordinary focus changes on the page
      // should scroll normally.
      if (target.closest(".bp6-portal") == null) return;
      if (window.scrollY === anchor) return;
      window.scrollTo(0, anchor);
    };

    // Capture, so the position is taken before React's own handlers run and
    // before the focus that follows them.
    window.addEventListener("pointerdown", remember, true);
    window.addEventListener("keydown", remember, true);
    document.addEventListener("focusin", restore, true);
    return () => {
      window.removeEventListener("pointerdown", remember, true);
      window.removeEventListener("keydown", remember, true);
      document.removeEventListener("focusin", restore, true);
    };
  }, []);
}
