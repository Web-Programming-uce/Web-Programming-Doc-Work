import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema, registrationSchema } from "./schemas";
import { mockAuth } from "./AuthProvider";
import { NativeLoginCancelled } from "./NativeOidcClient";
import { safeDestination } from "./AuthClient";
import { useAuthStore } from "./authStore";

const loginFormSchema = loginSchema.extend({
  displayName: z.string().optional(),
  confirmation: z.string().optional(),
});
type Values = z.infer<typeof loginFormSchema>;
const fields = [
  ["displayName", "Nombre", "text", "name"],
  ["email", "Correo electrónico", "email", "email"],
  ["password", "Contraseña", "password", "current-password"],
  ["confirmation", "Confirmar contraseña", "password", "new-password"],
] as const;

export function LoginPage({ registration = false }: { registration?: boolean }) {
  const client = useAuthStore((state) => state.client);
  const location = useLocation();
  const navigate = useNavigate();
  const completeSignIn = useAuthStore((state) => state.completeSignIn);
  useEffect(() => () => { void client?.cancelLogin?.(); }, [client]);
  const destination = safeDestination(location.state?.destination);
  const [redirecting, setRedirecting] = useState(false);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(registration ? loginFormSchema.superRefine((values, context) => {
      const result = registrationSchema.safeParse(values);
      if (!result.success) {
        for (const issue of result.error.issues) context.addIssue({ code: "custom", path: issue.path, message: issue.message });
      }
    }) : loginFormSchema),
  });

  async function submit(values?: Values) {
    if (!client || redirecting) return;
    setRedirecting(true);
    try {
      await (registration ? client.register(destination, values?.email) : client.login(destination, values?.email));
      if (await completeSignIn()) {
        navigate(destination, { replace: true });
      } else if (client.cancelLogin) {
        setRedirecting(false);
      }
    } catch (error) {
      if (!(error instanceof NativeLoginCancelled)) {
        setError("root", { message: "No pudimos iniciar la sesión. Inténtalo de nuevo." });
      }
      setRedirecting(false);
    }
  }

  const title = registration ? "Crear cuenta" : "Iniciar sesión";

  return <section className="py-8">
    <h1>{title}</h1>
    {!client && <p role="status">La autenticación no está disponible.</p>}
    {client?.cancelLogin && redirecting && <div>
      <p role="status">Completa la autenticación en tu navegador.</p>
      <button type="button" onClick={() => void client.cancelLogin?.()}>Cancelar inicio de sesión</button>
    </div>}
    <form noValidate onSubmit={mockAuth ? handleSubmit(submit) : (event) => {
      event.preventDefault();
      void submit();
    }}>
      {mockAuth && fields.filter(([name]) => registration || name === "email" || name === "password")
        .map(([name, label, type, autocomplete]) => <div key={name}>
          <label htmlFor={name}>{label}</label>
          <input id={name} type={type} autoComplete={registration && name === "password" ? "new-password" : autocomplete}
            aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? name + "-error" : undefined}
            {...register(name)} />
          {errors[name] && <p id={name + "-error"} role="alert">{errors[name]?.message}</p>}
        </div>)}
      {errors.root && <p role="alert">{errors.root.message}</p>}
      <button className="button button-primary" disabled={!client || isSubmitting || redirecting}>{title}</button>
    </form>
    <Link to={registration ? "/login" : "/registro"} state={{ destination }}>
      {registration ? "Iniciar sesión" : "Crear cuenta"}
    </Link>
  </section>;
}
