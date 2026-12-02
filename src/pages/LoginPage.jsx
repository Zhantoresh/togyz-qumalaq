import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import PageLoader from "../components/PageLoader.jsx";
import StateMessage from "../components/StateMessage.jsx";
import { useAuth } from "../hooks/useAuth.js";
import { useTranslation } from "../hooks/useTranslation.js";
import { authErrorKey, signInWithEmail, signInWithGoogle, signUpWithEmail } from "../services/auth.js";
import { firebaseEnabled } from "../services/firebase.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState("signin"); // "signin" | "signup"
  const [form, setForm] = useState({ email: "", password: "", nickname: "" });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [busy, setBusy] = useState(false);

  // after login: back to the page that sent us here (protected route), or the online lobby
  const from = location.state?.from?.pathname ?? "/online";

  if (!firebaseEnabled) {
    return (
      <section className="page page--narrow">
        <StateMessage type="info" title={t("errors.notConfigured")}>
          {t("errors.notConfiguredText")}
        </StateMessage>
      </section>
    );
  }
  if (loading) return <PageLoader />;
  if (user) return <Navigate to={from} replace />;

  const update = (field) => (event) => {
    setForm((old) => ({ ...old, [field]: event.target.value }));
    setErrors((old) => ({ ...old, [field]: undefined }));
    setSubmitError("");
  };

  function validate() {
    const next = {};
    if (!EMAIL_PATTERN.test(form.email.trim())) next.email = t("login.emailInvalid");
    if (form.password.length < 6) next.password = t("login.passwordShort");
    if (mode === "signup" && form.nickname.trim().length < 2) next.nickname = t("profile.nicknameLength");
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function run(action) {
    setBusy(true);
    setSubmitError("");
    try {
      await action();
      navigate(from, { replace: true });
    } catch (err) {
      setSubmitError(t(authErrorKey(err)));
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    run(() =>
      mode === "signin"
        ? signInWithEmail(form.email, form.password)
        : signUpWithEmail(form.email, form.password, form.nickname),
    );
  }

  return (
    <section className="page page--narrow login">
      <h1 className="page__title">{mode === "signin" ? t("login.title") : t("login.signupTitle")}</h1>
      <p className="page__lead">{t("login.lead")}</p>

      <div className="card login__card">
        <button type="button" className="btn btn--google btn--big" onClick={() => run(signInWithGoogle)} disabled={busy}>
          <span aria-hidden="true">G</span> {t("login.google")}
        </button>
        <div className="login__or">
          <span>{t("login.or")}</span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {mode === "signup" && (
            <label className="field">
              <span className="field__label">{t("profile.nickname")}</span>
              <input type="text" value={form.nickname} onChange={update("nickname")} maxLength={24} autoComplete="nickname" aria-invalid={Boolean(errors.nickname)} />
              {errors.nickname && <span className="field__error">{errors.nickname}</span>}
            </label>
          )}
          <label className="field">
            <span className="field__label">{t("login.email")}</span>
            <input type="email" value={form.email} onChange={update("email")} autoComplete="email" aria-invalid={Boolean(errors.email)} />
            {errors.email && <span className="field__error">{errors.email}</span>}
          </label>
          <label className="field">
            <span className="field__label">{t("login.password")}</span>
            <input
              type="password"
              value={form.password}
              onChange={update("password")}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              aria-invalid={Boolean(errors.password)}
            />
            {errors.password && <span className="field__error">{errors.password}</span>}
          </label>
          {submitError && <StateMessage type="error" title={submitError} />}
          <button type="submit" className="btn btn--big" disabled={busy}>
            {busy ? t("common.wait") : mode === "signin" ? t("login.signIn") : t("login.signUp")}
          </button>
        </form>

        <p className="login__switch">
          {mode === "signin" ? t("login.noAccount") : t("login.haveAccount")}{" "}
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setErrors({});
              setSubmitError("");
            }}
          >
            {mode === "signin" ? t("login.toSignUp") : t("login.toSignIn")}
          </button>
        </p>
      </div>
    </section>
  );
}
