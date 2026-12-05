import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

import { cn } from '@/shared/lib/utils';

type HeadingHintProps = {
  label: string;
  text: string;
};

const PANEL_MAX_WIDTH = 320;
const VIEWPORT_GAP = 16;
const HINT_OUT_MS = 140;

export function HeadingHint({ label, text }: HeadingHintProps) {
  const panelId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);
  const focusFrame = useRef(0);
  const closeTimer = useRef(0);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  const visibleRef = useRef(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [closing, setClosing] = useState(false);
  const open = hovered || focused;
  const showPanel = open || closing;

  useEffect(() => {
    return () => window.clearTimeout(closeTimer.current);
  }, []);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    visibleRef.current = true;
    setClosing(false);
  };

  const hide = () => {
    if (hoveredRef.current || focusedRef.current || !visibleRef.current) {
      return;
    }

    window.clearTimeout(closeTimer.current);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      visibleRef.current = false;
      setClosing(false);
      return;
    }

    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      if (hoveredRef.current || focusedRef.current) return;
      visibleRef.current = false;
      setClosing(false);
    }, HINT_OUT_MS);
  };

  useLayoutEffect(() => {
    const root = rootRef.current;
    const panel = panelRef.current;
    if (!open || !root || !panel) return;

    const place = () => {
      const buttonLeft = root.getBoundingClientRect().left;
      const width = Math.min(
        PANEL_MAX_WIDTH,
        window.innerWidth - VIEWPORT_GAP * 2,
      );
      const overflow = buttonLeft + width - (window.innerWidth - VIEWPORT_GAP);
      const shift = Math.min(0, -overflow);
      panel.style.width = `${width}px`;
      panel.style.marginLeft = `${shift}px`;
    };

    place();
    panel.style.animation = 'none';
    void panel.offsetWidth;
    panel.style.animation = '';
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open, text]);

  return (
    <span
      ref={rootRef}
      className="relative flex shrink-0 items-center"
      onPointerEnter={() => {
        hoveredRef.current = true;
        setHovered(true);
        show();
      }}
      onPointerLeave={() => {
        hoveredRef.current = false;
        setHovered(false);
        hide();
      }}
    >
      <button
        type="button"
        className="inline-flex size-5 items-center justify-center rounded-full border border-(--border-default) bg-(--surface-color) font-(family-name:--font-dm-sans) text-[11px] leading-none font-medium text-(--text-secondary) outline-none select-none focus-visible:ring-2 focus-visible:ring-(--primary-accent)/35"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? panelId : undefined}
        onFocus={(event) => {
          const button = event.currentTarget;
          const markKeyboardFocus = () => {
            if (button.isConnected && button.matches(':focus-visible')) {
              focusedRef.current = true;
              setFocused(true);
              show();
            }
          };
          markKeyboardFocus();
          focusFrame.current = requestAnimationFrame(markKeyboardFocus);
        }}
        onBlur={() => {
          cancelAnimationFrame(focusFrame.current);
          focusedRef.current = false;
          setFocused(false);
          hide();
        }}
      >
        ?
      </button>
      {showPanel ? (
        <span
          ref={panelRef}
          id={panelId}
          role="tooltip"
          data-state={open ? 'open' : 'closed'}
          aria-hidden={open ? undefined : true}
          className={cn(
            'heading-hint-panel absolute top-[calc(100%+0.5rem)] left-0 z-30 block max-w-xs rounded-[17px] border border-(--border-default) bg-(--surface-color) px-3.5 py-2.5 text-left text-sm leading-relaxed text-(--text-primary)',
            open ? 'heading-hint-in' : 'heading-hint-fade',
          )}
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
