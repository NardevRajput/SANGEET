import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AudioLines, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/Auth";
import { apiUrl } from "../lib/api";

async function post(path, body) {
  let response;
  try {
    response = await fetch(apiUrl(path), {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "SANGEET",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Unable to connect to the SANGEET server. Check your internet connection.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status}).`);
  return data;
}

const inputClass = "w-full rounded-lg border border-line bg-card px-3 py-2.5 text-sm outline-none focus:border-peach";
const PrimaryButton = ({ busy, children }) => (
  <button disabled={busy} className="mt-4 w-full rounded-full bg-peach py-2.5 text-sm font-semibold text-black disabled:opacity-60">
    {busy ? "Please wait…" : children}
  </button>
);

function Form({ mode }) {
  const { user, login } = useAuth();
  const nav = useNavigate();
  const signupMode = mode === "signup";
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "", code: "", terms: false });
  const [step, setStep] = useState("details");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const set = (key) => (event) => setForm((old) => ({ ...old, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));

  const submit = async (event) => {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      if (signupMode && step === "details") {
        if (!form.name.trim()) throw new Error("Enter your name.");
        if (!/^\S+@\S+\.\S+$/.test(form.email)) throw new Error("Enter a valid email address.");
        if (form.password.length < 8) throw new Error("Password must be at least 8 characters.");
        if (form.password !== form.confirm) throw new Error("Passwords do not match.");
        if (!form.terms) throw new Error("Accept the terms and conditions to continue.");
        await post("/api/auth/register/request-otp", {
          displayName: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password,
        });
        setStep("verify");
      } else if (signupMode) {
        await post("/api/auth/register/verify-otp", { email: form.email.trim().toLowerCase(), code: form.code.trim() });
        await login(form.email, form.password);
        nav("/", { replace: true });
      } else {
        await login(form.email, form.password);
        nav("/", { replace: true });
      }
    } catch (err) { setError(err.message || "Something went wrong."); }
    finally { setBusy(false); }
  };

  const resend = async () => {
    setError(""); setBusy(true);
    try {
      await post("/api/auth/register/request-otp", {
        displayName: form.name.trim(), email: form.email.trim().toLowerCase(), password: form.password,
      });
      setError("A new verification code has been sent.");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-full place-items-center bg-bg p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-panel p-6">
        <div className="flex items-center gap-2 text-xl font-semibold"><AudioLines className="text-peach" />SANGEET</div>
        <h1 className="mt-4 text-lg font-semibold">{signupMode ? (step === "verify" ? "Verify your email" : "Create your account") : "Welcome back"}</h1>
        {signupMode && step === "verify" && <p className="mt-2 text-sm text-mute">Enter the 6-digit code sent to <span className="text-white">{form.email}</span>. The code expires in 10 minutes.</p>}
        <div className="mt-4 flex flex-col gap-3">
          {signupMode && step === "details" && <input required aria-label="Full name" placeholder="Full name" value={form.name} onChange={set("name")} className={inputClass} />}
          {(mode === "login" || step === "details") && <input required aria-label="Email" type="email" placeholder="Email address" value={form.email} onChange={set("email")} className={inputClass} />}
          {(mode === "login" || step === "details") && <div className="relative">
            <input required aria-label="Password" minLength={8} type={show ? "text" : "password"} placeholder="Password" value={form.password} onChange={set("password")} className={inputClass} />
            <button type="button" aria-label="Show or hide password" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-mute">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>}
          {signupMode && step === "details" && <input required aria-label="Confirm password" type={show ? "text" : "password"} placeholder="Confirm password" value={form.confirm} onChange={set("confirm")} className={inputClass} />}
          {signupMode && step === "details" && <label className="flex gap-2 text-xs text-mute"><input type="checkbox" checked={form.terms} onChange={set("terms")} />I accept the terms and conditions</label>}
          {signupMode && step === "verify" && <input required aria-label="Email verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit verification code" value={form.code} onChange={set("code")} className={inputClass} />}
        </div>
        {mode === "login" && <Link className="mt-3 block text-right text-xs text-peach" to="/forgot-password">Forgot password?</Link>}
        {error && <p role="alert" className={`mt-3 text-sm ${error.startsWith("A new") ? "text-green-400" : "text-red-400"}`}>{error}</p>}
        <PrimaryButton busy={busy}>{signupMode ? (step === "verify" ? "Verify email & create account" : "Continue") : "Log in"}</PrimaryButton>
        {signupMode && step === "verify" && <button type="button" disabled={busy} onClick={resend} className="mt-3 w-full text-sm text-peach disabled:opacity-50">Resend verification code</button>}
        <p className="mt-4 text-center text-sm text-mute">{signupMode ? "Already have an account?" : "New to SANGEET?"} <Link className="text-peach" to={signupMode ? "/login" : "/signup"}>{signupMode ? "Log in" : "Sign up"}</Link></p>
        <p className="mt-3 text-center text-[11px] text-mute">Your account is secured by SANGEET server authentication.</p>
      </form>
    </div>
  );
}

export function Login() { return <Form mode="login" />; }
export function Signup() { return <Form mode="signup" />; }

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState("request");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      if (step === "request") {
        const result = await post("/api/auth/password/forgot", { email: email.trim().toLowerCase() });
        setMessage(result.message); setStep("reset");
      } else {
        const result = await post("/api/auth/password/reset", {
          email: email.trim().toLowerCase(), code: code.trim(), newPassword: password,
        });
        setMessage(result.message); setStep("done");
      }
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid min-h-full place-items-center bg-bg p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-panel p-6">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-mute hover:text-white"><ArrowLeft size={16}/>Back to login</Link>
        <div className="mt-4 flex items-center gap-2 text-xl font-semibold"><AudioLines className="text-peach"/>SANGEET</div>
        <h1 className="mt-4 text-lg font-semibold">Reset your password</h1>
        {step === "done" ? <p className="mt-3 text-sm text-green-400">{message} <Link to="/login" className="text-peach">Log in</Link></p> : (
          <div className="mt-4 flex flex-col gap-3">
            <input required type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} disabled={step === "reset"}/>
            {step === "reset" && <>
              <p className="text-xs text-mute">If the account exists, a 6-digit reset code has been sent. Check your inbox and spam folder.</p>
              <input required maxLength={6} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value)} className={inputClass}/>
              <input required minLength={8} maxLength={72} type="password" placeholder="New password (8–72 characters)" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass}/>
            </>}
            {message && <p className="text-sm text-green-400">{message}</p>}
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            <PrimaryButton busy={busy}>{step === "request" ? "Send reset code" : "Reset password"}</PrimaryButton>
          </div>
        )}
      </form>
    </div>
  );
}
