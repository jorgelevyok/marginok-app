import styles from "./Field.module.css";

interface InlineErrorProps {
  id: string;
  message: string;
}

export function InlineError({ id, message }: InlineErrorProps) {
  return (
    <p id={id} className={styles.error}>
      {message}
    </p>
  );
}
