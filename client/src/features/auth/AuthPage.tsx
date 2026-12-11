import { useState, type FormEvent, type ChangeEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, ImagePlus, LockKeyhole } from "lucide-react";
import { useAuth } from "../../app/AuthContext";
import { Button, Card, Field, Input, Textarea } from "../../components/ui";
import { ApiError, getErrorMessage } from "../../api/client";
import { notify } from "../../lib/notify";
import { errorMessage } from "../../lib/utils";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const signup = mode === "signup";
  const { setOrganization } = useAuth();
  const navigate = useNavigate();
  const [query] = useSearchParams();
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    description: "",
  });
  const [logo, setLogo] = useState<File>();
  const [preview, setPreview] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set =
    (key: keyof typeof values) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues((v) => ({ ...v, [key]: e.target.value }));
      setErrors((x) => ({ ...x, [key]: "" }));
    };
  const chooseLogo = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type) || file.size > 5 * 1024 * 1024) {
      notify.error("Choose a JPEG, PNG, WebP or GIF under 5 MB.");
      return;
    }
    setLogo(file);
    setPreview(URL.createObjectURL(file));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(values.email)) next.email = "Enter a valid email address.";
    if (!values.password || (signup && values.password.length < 8))
      next.password = signup ? "Use at least 8 characters." : "Enter your password.";
    if (signup && !values.name.trim()) next.name = "Enter your organization name.";
    if (signup && !values.phone.trim()) next.phone = "Enter a phone number.";
    if (Object.keys(next).length) {
      setErrors(next);
      notify.error("Check the highlighted fields.");
      return;
    }
    setBusy(true);
    try {
      let org;
      if (signup) {
        const data = new FormData();
        Object.entries(values).forEach(([k, v]) => {
          if (v) data.append(k, v);
        });
        if (logo) data.append("logo", logo);
        const { authApi } = await import("../../api/auth");
        org = await authApi.register(data);
      } else {
        const { authApi } = await import("../../api/auth");
        org = await authApi.login({
          email: values.email,
          password: values.password,
        });
      }
      setOrganization(org);
      notify.success(signup ? "Your workspace is ready." : "Welcome back.");
      navigate(query.get("returnTo") || "/app/dashboard", { replace: true });
    } catch (e) {
      const apiError = e instanceof ApiError ? e : undefined;
      if (apiError?.code === "EMAIL_IN_USE")
        setErrors((x) => ({ ...x, email: getErrorMessage(apiError.code) }));
      notify.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Link className="brand-lockup" to="/">
          <span className="brand-mark">g</span> gather
        </Link>
        <div className="auth-story-copy">
          <div className="eyebrow">A little more room to host</div>
          <h1>{signup ? "Bring your people together." : "Good to see you again."}</h1>
          <p>
            {signup
              ? "Create an inviting event experience, keep registration organized and stay close to every detail."
              : "Pick up where you left off and keep your next gathering moving."}
          </p>
        </div>
        <div className="auth-story-shape" />
        <span className="auth-story-note">
          Thoughtfully made for the moments that matter.
        </span>
      </section>
      <section className="auth-card-wrap">
        <Card className="auth-card">
          <h2>{signup ? "Create your workspace" : "Welcome back"}</h2>
          <p>
            {signup
              ? "Start with your organization details."
              : "Sign in to manage your events."}
          </p>
          <form onSubmit={submit} noValidate>
            {signup && (
              <>
                <Field label="Organization name" htmlFor="name" error={errors.name}>
                  <Input
                    id="name"
                    autoComplete="organization"
                    value={values.name}
                    onChange={set("name")}
                    placeholder="e.g. Northstar Studio"
                    aria-invalid={!!errors.name}
                  />
                </Field>
                <div className="split-fields">
                  <Field label="Contact email" htmlFor="email" error={errors.email}>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={set("email")}
                      placeholder="you@studio.com"
                      aria-invalid={!!errors.email}
                    />
                  </Field>
                  <Field label="Phone" htmlFor="phone" error={errors.phone}>
                    <Input
                      id="phone"
                      autoComplete="tel"
                      value={values.phone}
                      onChange={set("phone")}
                      placeholder="+1 555 010 2020"
                      aria-invalid={!!errors.phone}
                    />
                  </Field>
                </div>
                <Field label="About your organization" htmlFor="description">
                  <Textarea
                    id="description"
                    value={values.description}
                    onChange={set("description")}
                    placeholder="A short introduction"
                  />
                </Field>
                <div className="field-wrap" style={{ marginTop: 15 }}>
                  <span className="field-label">
                    Organization logo{" "}
                    <span style={{ fontWeight: 400, color: "#8b9189" }}>(optional)</span>
                  </span>
                  <label
                    className="button button-secondary"
                    style={{ cursor: "pointer" }}
                  >
                    <ImagePlus size={15} />
                    {logo?.name || "Choose an image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={chooseLogo}
                      hidden
                    />
                  </label>
                  {preview && (
                    <img
                      src={preview}
                      alt="Logo preview"
                      style={{
                        height: 46,
                        width: 46,
                        objectFit: "cover",
                        borderRadius: 9,
                        marginLeft: 10,
                        verticalAlign: "middle",
                      }}
                    />
                  )}
                  <p className="field-hint">JPEG, PNG, WebP or GIF, up to 5 MB.</p>
                </div>
              </>
            )}
            {!signup && (
              <Field label="Email address" htmlFor="email" error={errors.email}>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={set("email")}
                  placeholder="you@studio.com"
                />
              </Field>
            )}
            <Field
              label="Password"
              htmlFor="password"
              error={errors.password}
              hint={signup ? "At least 8 characters" : ""}
            >
              <div style={{ position: "relative" }}>
                <Input
                  id="password"
                  type={visible ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  value={values.password}
                  onChange={set("password")}
                  placeholder={signup ? "Create a password" : "Enter your password"}
                  style={{ paddingRight: 40 }}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                  style={{ position: "absolute", right: 5, top: 4 }}
                >
                  {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            <Button
              className="w-full"
              loading={busy}
              type="submit"
              style={{ width: "100%", marginTop: 19 }}
            >
              {signup ? "Create workspace" : "Sign in"}
              <LockKeyhole size={14} />
            </Button>
          </form>
          <div className="auth-foot">
            {signup ? "Already have an account?" : "New to Gather?"}{" "}
            <Link to={signup ? "/login" : "/signup"}>
              {signup ? "Sign in" : "Create a workspace"}
            </Link>
          </div>
          <div className="auth-foot" style={{ marginTop: 10 }}>
            <Link to="/admin/login">Platform admin</Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
