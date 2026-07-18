import { login } from "./actions";
import styles from "./login.module.css";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h1 className={styles.title}>Entrar</h1>
        {error && <p className={styles.error}>Login inválido. Tente de novo.</p>}
        <form action={login} className={styles.form}>
          <input name="email" type="email" placeholder="email" required className={styles.input} />
          <input name="password" type="password" placeholder="senha" required className={styles.input} />
          <button type="submit" className={styles.submit}>Entrar</button>
        </form>
      </div>
    </div>
  );
}
