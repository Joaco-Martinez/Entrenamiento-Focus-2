"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { usersService } from "@/services/users.service";

const passwordRules = {
  minLen: (v: string) => v.length >= 8,
  upper: (v: string) => /[A-Z]/.test(v),
  lower: (v: string) => /[a-z]/.test(v),
  number: (v: string) => /[0-9]/.test(v),
};

const isValidEmail = (value: string) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

const countries = [
  { code: "AR", label: "🇦🇷 Argentina" },
  { code: "BO", label: "🇧🇴 Bolivia" },
  { code: "CL", label: "🇨🇱 Chile" },
  { code: "CO", label: "🇨🇴 Colombia" },
  { code: "CR", label: "🇨🇷 Costa Rica" },
  { code: "CU", label: "🇨🇺 Cuba" },
  { code: "DO", label: "🇩🇴 República Dominicana" },
  { code: "EC", label: "🇪🇨 Ecuador" },
  { code: "SV", label: "🇸🇻 El Salvador" },
  { code: "ES", label: "🇪🇸 España" },
  { code: "GT", label: "🇬🇹 Guatemala" },
  { code: "HN", label: "🇭🇳 Honduras" },
  { code: "MX", label: "🇲🇽 México" },
  { code: "NI", label: "🇳🇮 Nicaragua" },
  { code: "PA", label: "🇵🇦 Panamá" },
  { code: "PY", label: "🇵🇾 Paraguay" },
  { code: "PE", label: "🇵🇪 Perú" },
  { code: "PR", label: "🇵🇷 Puerto Rico" },
  { code: "UY", label: "🇺🇾 Uruguay" },
  { code: "VE", label: "🇻🇪 Venezuela" },
  { code: "US", label: "🇺🇸 Estados Unidos" },
  { code: "BR", label: "🇧🇷 Brasil" },
  { code: "IT", label: "🇮🇹 Italia" },
  { code: "FR", label: "🇫🇷 Francia" },
  { code: "DE", label: "🇩🇪 Alemania" },
  { code: "CA", label: "🇨🇦 Canadá" },
  { code: "GB", label: "🇬🇧 Reino Unido" },
];

export default function RegisterPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuth, loading: authLoading } = useAuth();

  const [fullName, setFullName] = useState("");
  const [firstName, ...rest] = fullName.trim().split(/\s+/);
  const lastName = rest.join(" ");
  const [showPassword, setShowPassword] = useState(false);
  const [country, setCountry] = useState("AR");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const redirectTo = useMemo(
    () => searchParams.get("redirect") || "/login",
    [searchParams]
  );

  useEffect(() => {
    if (!authLoading && isAuth) {
      router.replace("/");
    }
  }, [authLoading, isAuth, router]);

  const checks = useMemo(() => {
    return {
      minLen: passwordRules.minLen(password),
      upper: passwordRules.upper(password),
      lower: passwordRules.lower(password),
      number: passwordRules.number(password),
    };
  }, [password]);

  const validate = () => {
    if (!firstName || !lastName) return "Ingresá tu nombre y apellido.";
    if (!isValidEmail(email)) return "Ingresá un correo electrónico válido.";
    if (!country) return "Seleccioná tu país.";

    if (!checks.minLen) {
      return "La contraseña debe tener mínimo 8 caracteres.";
    }

    if (!checks.upper) {
      return "La contraseña debe tener al menos 1 mayúscula.";
    }

    if (!checks.lower) {
      return "La contraseña debe tener al menos 1 minúscula.";
    }

    if (!checks.number) {
      return "La contraseña debe tener al menos 1 número.";
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSubmitting(true);

      await usersService.register({
        email: email.trim().toLowerCase(),
        password,
        firstName,
        lastName,
        country: country.trim().toUpperCase(),
      });

      setSuccess("✅ Cuenta creada. Ahora podés iniciar sesión.");

      setTimeout(() => {
        router.replace(
          `/login?redirect=${encodeURIComponent(redirectTo || "/")}`
        );
      }, 800);
    } catch (err: any) {
      setError(err?.message || "No se pudo crear la cuenta. Probá de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0B0B0B] text-white">
        <p className="text-white/70">Cargando...</p>
      </div>
    );
  }

  return (
  <div className="mt-16 min-h-screen bg-[#0B0B0B] text-white">
    {/* BG glow */}
    <div className="pointer-events-none fixed inset-0">
      <div className="absolute left-1/2 top-[-128px] h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-yellow-400/10 blur-[120px]" />
      <div className="absolute bottom-[-120px] right-[-120px] h-[420px] w-[420px] rounded-full bg-yellow-400/5 blur-[120px]" />
    </div>

    {/* MAIN */}
    <main className="relative z-10 mx-auto grid max-w-6xl items-start gap-6 px-5 py-6 md:gap-10 md:px-6 md:py-16 md:grid-cols-2">
      
      {/* LEFT */}
      <div className="hidden md:block">
        <h1 className="text-4xl font-extrabold leading-tight md:text-6xl">
          Creá tu cuenta y <span className="text-yellow-400">empezá</span>
          <br />
          hoy mismo
        </h1>

        <div className="mt-6 h-[3px] w-16 rounded-full bg-yellow-400" />

        <p className="mt-6 max-w-xl text-base leading-relaxed text-white/70">
          Registrate para acceder a cursos, recursos y a la parte premium si
          tenés suscripción activa.
        </p>

        <div className="mt-6 flex flex-wrap gap-4 text-sm text-white/70">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
            Acceso inmediato
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
            Contenido premium
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1">
            Soporte y recursos
          </span>
        </div>
      </div>

      {/* RIGHT */}
      <div className="mx-auto w-full max-w-md">
        <div className="rounded-2xl border border-yellow-400/20 bg-white/[0.03] p-6 shadow-[0_0_0_1px_rgba(250,204,21,0.06),0_20px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur">
          <div className="mb-5">
            <h2 className="text-xl font-bold">Crear cuenta</h2>
            <p className="mt-1 text-sm text-white/60">
              Completá estos cuatro datos para empezar.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          {success && (
            <div role="status" className="mb-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="fullName" className="mb-2 block text-sm font-semibold text-white/85">
                Nombre y apellido
              </label>
              <input
                id="fullName" name="fullName" autoComplete="name" required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                type="text"
                placeholder="Joaquín Martínez"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-white/85">
                Correo electrónico
              </label>
              <input
                id="email" name="email" autoComplete="email" required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="tu@correo.com"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3"
              />
            </div>

            <div>
              <label htmlFor="country" className="mb-2 block text-sm font-semibold text-white/85">
                País
              </label>
              <select
                id="country" name="country" autoComplete="country" required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3"
              >
                {countries.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-white/85">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password" name="password" autoComplete="new-password" required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby="password-help"
                  placeholder="Creá tu contraseña"
                  className="w-full rounded-xl border border-white/10 bg-black/40 py-3 pl-4 pr-24"
                />
                <button
                  type="button"
                  aria-controls="password"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setShowPassword(shown => !shown)}
                  className="absolute inset-y-0 right-0 px-4 text-sm font-semibold text-yellow-400"
                >
                  {showPassword ? "Ocultar" : "Mostrar"}
                </button>
              </div>
              <p id="password-help" className="mt-2 text-sm leading-5 text-white/70">
                Mínimo 8 caracteres, con mayúscula, minúscula y número.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-yellow-400 px-4 py-3 font-bold text-black hover:bg-yellow-300"
            >
              {submitting ? "Creando..." : "Crear cuenta"}
            </button>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-white/45">
          © {new Date().getFullYear()} Entrenamiento Focus
        </p>
      </div>
    </main>
  </div>
);
}
