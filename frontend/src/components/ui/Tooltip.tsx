import {
  cloneElement,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/cn";
import styles from "./Tooltip.module.css";

interface TooltipChildProps {
  "aria-describedby"?: string;
}

interface TooltipProps {
  content: string;
  children: ReactElement<TooltipChildProps>;
  placement?: "top" | "bottom";
}

const VIEWPORT_GAP = 8;
const TOOLTIP_GAP = 6;

export function Tooltip({
  content,
  children,
  placement = "top",
}: TooltipProps) {
  const tooltipId = useId();
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    const updatePosition = () => {
      const trigger = wrapperRef.current;
      const tooltip = tooltipRef.current;
      if (!trigger || !tooltip) {
        return;
      }

      const triggerRect = trigger.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      const spaceAbove = triggerRect.top - VIEWPORT_GAP;
      const spaceBelow = window.innerHeight - triggerRect.bottom - VIEWPORT_GAP;
      const fitsAbove = spaceAbove >= tooltipRect.height + TOOLTIP_GAP;
      const fitsBelow = spaceBelow >= tooltipRect.height + TOOLTIP_GAP;
      const placeBelow =
        placement === "bottom"
          ? fitsBelow || !fitsAbove
          : !fitsAbove && fitsBelow;

      const top = placeBelow
        ? triggerRect.bottom + TOOLTIP_GAP
        : triggerRect.top - tooltipRect.height - TOOLTIP_GAP;
      const unclampedLeft = triggerRect.right - tooltipRect.width;
      const left = Math.min(
        Math.max(VIEWPORT_GAP, unclampedLeft),
        window.innerWidth - tooltipRect.width - VIEWPORT_GAP,
      );

      setCoords({ top, left });
    };

    updatePosition();
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open, content, placement]);

  return (
    <span
      ref={wrapperRef}
      className={styles.wrapper}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {cloneElement(children, { "aria-describedby": tooltipId })}
      {createPortal(
        <span
          ref={tooltipRef}
          id={tooltipId}
          role="tooltip"
          className={cn(styles.tooltip, open && styles.open)}
          style={{ top: coords.top, left: coords.left }}
        >
          {content}
        </span>,
        document.body,
      )}
    </span>
  );
}
