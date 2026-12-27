import { Link } from "react-router-dom";
import styles from "./Logo.module.css";

interface LogoProps {
  onClick?: () => void;
}

export function Logo({ onClick }: LogoProps) {
  return (
    <Link to="/dashboard" className={styles.logo} onClick={onClick}>
      <span className={styles.mark} aria-hidden="true">
        M
      </span>
      <span className={styles.wordmark}>
        Margen<span className={styles.accent}>OK</span>
      </span>
    </Link>
  );
}
