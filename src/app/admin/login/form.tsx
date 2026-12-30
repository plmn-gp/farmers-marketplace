"use client";
import { useActionState } from "react";
import { login } from "./actions";
export function LoginForm() {
  const [state, action, pending] = useActionState(login, {
    message: "",
    email: "",
  });
  return (
    <form action={action} className="admin-login-form">
      <label htmlFor="email">Служебен имейл</label>
      <input
        id="email"
        name="email"
        type="email"
        defaultValue={state.email}
        autoComplete="username"
        required
      />
      <label htmlFor="password">Парола</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
      />
      {state.message && <p role="alert">{state.message}</p>}
      <button className="admin-primary" disabled={pending}>
        {pending ? "Проверка…" : "Вход"}
      </button>
    </form>
  );
}
