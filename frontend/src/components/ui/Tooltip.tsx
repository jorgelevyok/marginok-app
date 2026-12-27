import { cloneElement, useId, type ReactElement } from "react";
import styles from "./Tooltip.module.css";

interface TooltipChildProps {
  "aria-describedby"?: string;
}

interface TooltipProps {
  content: string;
  children: ReactElement<TooltipChildProps>;
}

export function Tooltip({ content, children }: TooltipProps) {
  const tooltipId = useId();

  return (
    <span className={styles.wrapper}>
      {cloneElement(children, { "aria-describedby": tooltipId })}
      <span id={tooltipId} role="tooltip" className={styles.tooltip}>
        {content}
      </span>
    </span>
  );
}
