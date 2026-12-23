import { LanguageSwitcher } from "./components/shared/LanguageSwitcher";
import { useTranslation } from "./i18n";
import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowRight,
  Check,
  ChevronDown,
  ClipboardList,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  LayoutDashboard,
  CloudRain,
  LogOut,
  Package,
  Radio,
  ShieldCheck,
  Waves,
  WifiOff,
} from "lucide-react";

import { LoginAtlas } from "./LoginAtlas";
import { DisasterMap } from "./DisasterMap";
import { DonorPortal } from "./demo/DonorPortal";
import { ReliefBoard } from "./demo/ReliefBoard";
import { ShelterDirectory } from "./demo/ShelterDirectory";
import { DistrictForecast } from "./demo/DistrictForecast";
import { operatorToken, signInOperator, signOutOperator } from "./demo/operator";
import "./operations.css";
import "./login-atlas.css";

const email = "officer@floodblast.test",
  password = "FloodDemo24!";
const sections = ["Incidents", "Relief", "Shelters", "Contacts"] as const;
type Section = (typeof sections)[number];
type Entry = {
  id: string;
  name: string;
  district: string;
  detail: string;
  status: string;
};
const statuses: Record<Section, string[]> = {
  Incidents: ["Reported", "Verified", "Resolved"],
  Relief: ["Requested", "Pledged", "Delivered"],
  Shelters: ["Open", "At capacity", "Closed"],
  Contacts: ["Duty contact", "Off duty"],
};
const initial: Record<Section, Entry[]> = {
  Incidents: [
    {
      id: "INC-101",
      name: "Rising water near Kelani River",
      district: "Gampaha",
      detail: "Water level report awaiting field verification.",
      status: "Reported",
    },
    {
      id: "INC-102",
      name: "Access road submerged",
      district: "Kalutara",
      detail: "Field team confirmed a blocked access road.",
      status: "Verified",
    },
    {
      id: "INC-103",
      name: "Landslide blocks hillside road",
      district: "Badulla",
      detail: "A field team has marked the affected road and is checking alternate access.",
      status: "Verified",
    },
    {
      id: "INC-104",
      name: "Flash flooding near residential streets",
      district: "Batticaloa",
      detail: "Reports of street flooding are awaiting field verification.",
      status: "Reported",
    },
  ],
  Relief: [
    {
      id: "REL-101",
      name: "Lunch parcels",
      district: "Gampaha",
      detail: "80 meal packs requested for the community shelter.",
      status: "Requested",
    },
    {
      id: "REL-102",
      name: "Drinking water delivery",
      district: "Kalutara",
      detail: "120 bottles pledged for the school relief center.",
      status: "Pledged",
    },
    {
      id: "REL-103",
      name: "Blankets and sleeping mats",
      district: "Badulla",
      detail: "25 blankets and 25 sleeping mats delivered to the reception hall.",
      status: "Delivered",
    },
  ],
  Shelters: [
    {
      id: "SH-101",
      name: "Community reception hall",
      district: "Gampaha",
      detail: "42 of 80 places occupied · Drinking water available",
      status: "Open",
    },
    {
      id: "SH-102",
      name: "School relief center",
      district: "Kalutara",
      detail: "50 of 50 places occupied · Accessible entrance",
      status: "At capacity",
    },
    {
      id: "SH-103",
      name: "Hillside community reception hall",
      district: "Badulla",
      detail: "18 of 40 places occupied · Bedding available",
      status: "Open",
    },
  ],
  Contacts: [
    {
      id: "CT-101",
      name: "District coordination desk",
      district: "Kalutara",
      detail: "Demo contact · Operations liaison",
      status: "Duty contact",
    },
    {
      id: "CT-102",
      name: "Shelter coordination desk",
      district: "Gampaha",
      detail: "Shelter intake and capacity · gampaha-shelters@example.com",
      status: "Duty contact",
    },
    {
      id: "CT-103",
      name: "Road clearance liaison",
      district: "Badulla",
      detail: "Road closures and clearance updates · badulla-roads@example.com",
      status: "Off duty",
    },
    {
      id: "CT-104",
      name: "Flood response desk",
      district: "Batticaloa",
      detail: "Flood reports and response coordination · batticaloa-response@example.com",
      status: "Duty contact",
    },
  ],
};

function loadRecords(): Record<Section, Entry[]> {
  const saved: Record<Section, Entry[]> | null = JSON.parse(
    localStorage.getItem("fb.records") || "null",
  );
  if (!saved) return initial;

  // Add missing samples without overwriting saved records or status changes.
  for (const section of sections) {
    const rows = saved[section] || [];
    const ids = new Set(rows.map(({ id }) => id));
    saved[section] = [...rows, ...initial[section].filter(({ id }) => !ids.has(id))];
  }
  return saved;
}
function Brand() {
  return (
    <div className="fb-brand">
      <span>
        <Waves size={25} />
      </span>{" "}
      FloodBlast
    </div>
  );
}
function statusSlug(status: string) {
  return status.toLowerCase().replace(/\s+/g, "-");
}
async function digest(value: string) {
  const data = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(data), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
function Login({ enter }: { enter: (name: string) => void }) {
  const { t } = useTranslation();
  const [signup, setSignup] = useState(false),
    [mail, setMail] = useState(""),
    [pass, setPass] = useState(""),
    [show, setShow] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    const key = mail.trim().toLowerCase();
    const users: Record<string, string> = JSON.parse(
      localStorage.getItem("fb.accounts") || "{}",
    );
    if (signup && (key === email || users[key])) {
      setError("This email already has a demo account.");
      return;
    }
    if (signup) {
      users[key] = await digest(key + pass);
      localStorage.setItem("fb.accounts", JSON.stringify(users));
    } else if (
      !(key === email && pass === password) &&
      users[key] !== (await digest(key + pass))
    ) {
      setError("Check your email and password.");
      return;
    }
    if (key === email && !signup) await signInOperator(key, pass);
    enter(key);
  }
  return (
    <main className="login">
      <a className="skip-link" href="#login-form">{t("Skip to sign-in")}</a>
      <header>
        <Brand />
        <div className="header-actions">
          <LanguageSwitcher />
          <small className="live-dot"><i /> {t("Development workspace")}</small>
        </div>
      </header>
      <div className="login-grid">
        <LoginAtlas />
        <section className="auth">
          <div className="auth-inner">
            <ShieldCheck className="shield" />
            <h2>{t(signup ? "Create an account" : "Welcome back")}</h2>
            <p>
              {t(signup
                ? "Create a local development account."
                : "Sign in to your operations workspace.")}
            </p>
            <form id="login-form" onSubmit={submit}>
              <label>
                {t("Email address")}
                <input
                  required
                  type="email"
                  autoComplete="username"
                  value={mail}
                  placeholder="officer@example.com"
                  onChange={(e) => setMail(e.target.value)}
                />
              </label>
              <label>
                {t("Password")}
                <span className="pass">
                  <input
                    type={show ? "text" : "password"}
                    autoComplete={signup ? "new-password" : "current-password"}
                    required
                    minLength={signup ? 8 : 1}
                    value={pass}
                    placeholder={
                      t(signup ? "At least 8 characters" : "Enter your password")
                    }
                    onChange={(e) => setPass(e.target.value)}
                  />
                  <button
                    type="button"
                    aria-label={t(show ? "Hide password" : "Show password")}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
              {error && <p role="alert">{t(error)}</p>}
              <button className="primary">
                {t(signup ? "Create account" : "Sign in")}
                <ArrowRight size={18} />
              </button>
            </form>
            <div className="creds">
              <b>
                <KeyRound size={14} /> {t("Demo credentials")}
              </b>
              <code>
                {email}
                <br />
                {password}
              </code>
              <button
                onClick={() => {
                  setMail(email);
                  setPass(password);
                  setSignup(false);
                  setError("");
                }}
              >
                {t("Use demo account")} <ArrowRight size={13} />
              </button>
            </div>
            <p className="switch">
              {t(signup ? "Already registered?" : "New to the workspace?")}{" "}
              <button
                onClick={() => {
                  setSignup(!signup);
                  setError("");
                  setPass("");
                }}
              >
                {t(signup ? "Sign in" : "Sign up")}
              </button>
            </p>
            <p className="switch"><a className="human-link" href="/donor">{t("Donor portal")}</a></p>
          </div>
        </section>
      </div>
    </main>
  );
}
function Workspace({ leave }: { leave: () => void }) {
  const { t } = useTranslation();
  const nav = (url: string) => window.location.assign(url),
    path = window.location.pathname.split("/")[1],
    section = sections.find((s) => s.toLowerCase() === path);
  const [data, setData] = useState(loadRecords),
    [query, setQuery] = useState(""),
    [statusFilter, setStatusFilter] = useState<string>("All"),
    [expandedId, setExpandedId] = useState<string | null>(null),
    [adding, setAdding] = useState(false),
    [feedback, setFeedback] = useState(""),
    [isOnline, setIsOnline] = useState(() => (typeof navigator !== "undefined" ? navigator.onLine : true));

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(""), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function save(s: Section, rows: Entry[], message?: string) {
    const next = { ...data, [s]: rows };
    localStorage.setItem("fb.records", JSON.stringify(next));
    setData(next);
    if (message) setFeedback(message);
  }
  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!section) return;
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name"));
    save(
      section,
      [
        {
          id: crypto.randomUUID().slice(0, 8).toUpperCase(),
          name,
          district: String(f.get("district")),
          detail: String(f.get("detail")),
          status: statuses[section][0],
        },
        ...data[section],
      ],
      `${t("Save record")}: ${name}`,
    );
    setAdding(false);
  }
  const activeSection: Section = section || "Incidents";
  const sectionRows = data[activeSection];
  const sampleIds = new Set(initial[activeSection].map((row) => row.id));
  function recordText(row: Entry, value: string) {
    return sampleIds.has(row.id) ? t(value) : value;
  }
  const visibleRecords = sectionRows.filter((row) => {
    const matchesStatus = statusFilter === "All" || row.status === statusFilter;
    const matchesQuery = [row.name, row.district, recordText(row, row.name), recordText(row, row.district)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchesStatus && matchesQuery;
  });
  const icons = [Activity, Package, Layers, Radio];
  const navIcons = { Overview: LayoutDashboard, Incidents: Activity, Relief: Package, Shelters: Layers, Contacts: Radio };
  const forecast = path === "forecast";
  const sectionStatuses = statuses[activeSection];
  return (
    <main className="workspace">
      <a className="skip-link" href="#workspace-main">{t("Skip to main content")}</a>
      <header>
        <Brand />
        <div className="header-actions">
          <LanguageSwitcher />
          <button onClick={leave}>
            <LogOut size={16} /> {t("Sign out")}
          </button>
        </div>
      </header>
      <nav aria-label={t("Operations sections")}>
        {(["Overview", ...sections] as const).map((s) => {
          const Icon = navIcons[s];
          return (
          <a
            key={s}
            href={s === "Overview" ? "/" : "/" + s.toLowerCase()}
            aria-current={!forecast && s === (section || "Overview") ? "page" : undefined}
          >
            <Icon size={16} aria-hidden="true" />{t(s)}
          </a>
          );
        })}
        <a href="/forecast" aria-current={forecast ? "page" : undefined}><CloudRain size={16} aria-hidden="true" />{t("Forecast")}</a>
      </nav>
      <div className="work-body" id="workspace-main">
        {!isOnline && (
          <div className="fb-connection-banner" role="alert">
            <WifiOff size={16} aria-hidden="true" />
            <span>{t("Offline mode — changes are saved locally in this browser.")}</span>
          </div>
        )}
        {feedback && (
          <div className="fb-toast" role="status" aria-live="polite">
            <Check size={15} aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}
        <small className="live-dot">
          <i /> {t("Local demo workspace")}
        </small>
        <h1>{t(forecast ? "District forecasting" : section || "Operations overview")}</h1>
        {forecast && <div className="humanitarian"><DistrictForecast /></div>}
        {section === "Relief" && <div className="humanitarian"><ReliefBoard operator={operatorToken()} /></div>}
        {section === "Shelters" && <div className="humanitarian"><ShelterDirectory operator={operatorToken()} /></div>}
        {!forecast && (!section ? (
          <>
            <DisasterMap incidents={data.Incidents} />
            <div className="metrics">
              {sections.map((s, i) => {
                const Icon = icons[i];
                return (
                  <button key={s} onClick={() => nav("/" + s.toLowerCase())}>
                    <Icon />
                    <strong>{data[s].length}</strong>
                    {t(s)}
                    <ArrowRight size={15} />
                  </button>
                );
              })}
            </div>
            <h2>{t("Incident register")}</h2>
          </>
        ) : (
          <div className="tools">
            <input
              type="search"
              aria-label={t("Search records")}
              placeholder={t("Search name or district")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>
              {t(adding ? "Cancel" : "+ Add record")}
            </button>
          </div>
        ))}
        {adding && section && (
          <form className="entry" onSubmit={add}>
            {["name", "district", "detail"].map((n) => (
              <label key={n}>
                {t(n)}
                <input required name={n} />
              </label>
            ))}
            <button className="primary">
              <Check size={16} /> {t("Save record")}
            </button>
          </form>
        )}
        {!forecast && (
          <div className="fb-filter-pills" role="group" aria-label={t("Filter by status")}>
            <button
              type="button"
              className="fb-filter-pill"
              aria-pressed={statusFilter === "All"}
              onClick={() => setStatusFilter("All")}
            >
              {t("All")}
              <span className="fb-pill-count">{sectionRows.length}</span>
            </button>
            {sectionStatuses.map((st) => {
              const count = sectionRows.filter((row) => row.status === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  className="fb-filter-pill"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                >
                  {t(st)}
                  <span className="fb-pill-count">{count}</span>
                </button>
              );
            })}
          </div>
        )}
        {!forecast && <div className="records">
          {visibleRecords.map((r) => {
            const isExpanded = expandedId === r.id;
            const currentIdx = sectionStatuses.indexOf(r.status);
            const nextStatus = sectionStatuses[(currentIdx + 1) % sectionStatuses.length];
            return (
            <article key={r.id} className={isExpanded ? "is-expanded" : undefined}>
              <ClipboardList aria-hidden="true" />
              <div>
                <small>{recordText(r, r.district)}</small>
                <h3>{recordText(r, r.name)}</h3>
                <p>{recordText(r, r.detail)}</p>
              </div>
              <div className="fb-record-actions">
                {section ? (
                  <select
                    className="status-chip"
                    data-status={statusSlug(r.status)}
                    aria-label={t("Status for {name}", { name: recordText(r, r.name) })}
                    value={r.status}
                    onChange={(e) =>
                      save(
                        section,
                        data[section].map((x) =>
                          x.id === r.id ? { ...x, status: e.target.value } : x,
                        ),
                        `${recordText(r, r.name)} → ${t(e.target.value)}`,
                      )
                    }
                  >
                    {statuses[section].map((s) => (
                      <option key={s} value={s}>{t(s)}</option>
                    ))}
                  </select>
                ) : (
                  <span className="status-chip" data-status={statusSlug(r.status)}>{t(r.status)}</span>
                )}
                <button
                  type="button"
                  className="fb-expand-btn"
                  aria-expanded={isExpanded}
                  aria-label={`${isExpanded ? "Collapse" : "Expand"} ${recordText(r, r.name)}`}
                  onClick={() => setExpandedId(isExpanded ? null : r.id)}
                >
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
              </div>
              {isExpanded && (
                <div className="fb-record-extra">
                  <div className="fb-record-meta">
                    <code>{r.id}</code>
                    <span>{recordText(r, r.district)}</span>
                    <span>{t(r.status)}</span>
                  </div>
                  {section && (
                    <button
                      type="button"
                      className="fb-quick-btn"
                      onClick={() =>
                        save(
                          section,
                          data[section].map((x) =>
                            x.id === r.id ? { ...x, status: nextStatus } : x,
                          ),
                          `${recordText(r, r.name)} → ${t(nextStatus)}`,
                        )
                      }
                    >
                      {t(nextStatus)} <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </article>
            );
          })}
          {visibleRecords.length === 0 && <p className="records-empty">{t("No matching records.")}</p>}
        </div>}
      </div>
    </main>
  );
}
export function Demo() {
  const { language, t } = useTranslation();
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t("FloodBlast Dashboard");
  }, [language, t]);
  if (window.location.pathname === "/donor") return <DonorPortal />;
  if (!sessionStorage.getItem("fb.session")) {
    return <Login enter={name => {
      sessionStorage.setItem("fb.session", name);
      window.location.assign("/");
    }} />;
  }
  return <Workspace leave={() => {
    sessionStorage.removeItem("fb.session");
    signOutOperator();
    window.location.assign("/login");
  }} />;
}
