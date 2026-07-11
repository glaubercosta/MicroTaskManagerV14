import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <main style={{ maxWidth: 320, margin: "80px auto", fontFamily: "sans-serif" }}>
      <h1>Entrar</h1>
      {error && <p style={{ color: "crimson" }}>Login inválido. Tente de novo.</p>}
      <form action={login} style={{ display: "grid", gap: 8 }}>
        <input name="email" type="email" placeholder="email" required />
        <input name="password" type="password" placeholder="senha" required />
        <button type="submit">Entrar</button>
      </form>
    </main>
  );
}
