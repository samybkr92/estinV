import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useUi, TONE } from "../context/UiContext.jsx";
import { useNow, pad, locale, longDate, toMin } from "../hooks/useNow.js";
import Icon from "../components/Icon.jsx";
import { SkeletonCard } from "../components/Skeleton.jsx";

const API = import.meta.env.VITE_API_URL || "";

/* ── Analog clock ─────────────────────────────────────────────── */
function AnalogClock({ now }) {
  const d = new Date(now);
  const h = d.getHours() % 12, m = d.getMinutes(), s = d.getSeconds();
  const hands = [
    { deg: h * 30 + m * 0.5, w: 4.5, len: 27, col: "var(--txt)"    },
    { deg: m * 6 + s * 0.1,  w: 3.5, len: 37, col: "var(--txt)"    },
    { deg: s * 6,            w: 1.8, len: 41, col: "var(--accent)" },
  ];
  return (
    <div className="aclock">
      <div className="aclock-face" />
      {Array.from({ length: 12 }).map((_, i) => {
        const major = i % 3 === 0;
        return (
          <span key={i} className="aclock-tick" style={{
            transform: `translateX(-50%) rotate(${i * 30}deg)`,
            height: major ? 14 : 7, width: major ? 3 : 1.6,
            background: major ? "var(--txt)" : "var(--txt3)",
          }} />
        );
      })}
      {hands.map((hd, i) => (
        <span key={i} className="aclock-hand" style={{
          transform: `translateX(-50%) rotate(${hd.deg}deg)`,
          width: hd.w, height: `${hd.len}%`, background: hd.col,
        }} />
      ))}
      <span className="aclock-pin" />
    </div>
  );
}

/* ── Conic progress ring ──────────────────────────────────────── */
function Ring({ value, max, label, tone = "var(--accent)" }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, minWidth: 0 }}>
      <div className="ring" style={{ background: `conic-gradient(${tone} ${pct * 3.6}deg, var(--chip) 0deg)` }}>
        <span className="num">{value}</span>
      </div>
      <span className="micro" style={{ textAlign: "center" }}>{label}</span>
    </div>
  );
}

export default function DashboardPage() {
  const location = useLocation();
  const { user, isProfessor, isAdministration, canCreateEvent } = useAuth();
  const { t, lang, isRTL } = useUi();
  const now = useNow();

  const [showIntro, setShowIntro] = useState(Boolean(location.state?.fromLogin));
  const [events,     setEvents]     = useState([]);
  const [schedule,   setSchedule]   = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [lostItems,  setLostItems]  = useState([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    if (!showIntro) return;
    const ti = setTimeout(() => setShowIntro(false), 2000);
    return () => clearTimeout(ti);
  }, [showIntro]);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    const q = new URLSearchParams();
    if (user?.year)    q.set("year", user.year);
    if (user?.section) q.set("section", user.section);

    Promise.allSettled([
      fetch(`${API}/api/events`).then((r) => r.json()),
      fetch(`${API}/api/schedule?${q}`).then((r) => r.json()),
      fetch(`${API}/api/attendance?date=${today}`).then((r) => r.json()),
      fetch(`${API}/api/lost-found?status=open`).then((r) => r.json()),
    ]).then(([ev, sc, att, lf]) => {
      if (ev.status === "fulfilled" && Array.isArray(ev.value)) {
        const cutoff = Date.now() - 24 * 3600000;
        setEvents(ev.value.filter((e) => new Date(e.datetime).getTime() > cutoff).slice(0, 5));
      }
      if (sc.status  === "fulfilled" && Array.isArray(sc.value))  setSchedule(sc.value);
      if (att.status === "fulfilled" && Array.isArray(att.value)) setAttendance(att.value);
      if (lf.status  === "fulfilled" && Array.isArray(lf.value))  setLostItems(lf.value);
    }).finally(() => setLoading(false));
  }, [user?.year, user?.section]);

  const firstName = user?.name?.split(" ")[0] || "";
  const d = new Date(now);
  const clockTime = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const minsNow   = d.getHours() * 60 + d.getMinutes();
  const todayDow  = d.getDay();

  const todaySlots = useMemo(() => schedule
    .filter((s) => s.dayOfWeek === todayDow && !s.cancelled)
    .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || "")), [schedule, todayDow]);

  /* Next session + live countdown, both derived from real schedule data. */
  const nextSlot = todaySlots.find((s) => toMin(s.startTime) > minsNow);
  const liveSlot = todaySlots.find((s) => toMin(s.startTime) <= minsNow && toMin(s.endTime) > minsNow);
  const untilNext = nextSlot ? toMin(nextSlot.startTime) * 60000 + new Date(now).setHours(0, 0, 0, 0) - now : 0;
  const cd = untilNext > 0
    ? `${pad(Math.floor(untilNext / 3600000))}:${pad(Math.floor(untilNext / 60000) % 60)}`
    : null;

  /* Week load — real counts per weekday from the schedule. */
  const weekLoad = useMemo(() => {
    const days = [0, 1, 2, 3, 4];
    return days.map((dow) => {
      const slots = schedule.filter((s) => s.dayOfWeek === dow && !s.cancelled);
      return {
        dow,
        cours: slots.filter((s) => ["cours", "lecture"].includes((s.type || "").toLowerCase())).length,
        other: slots.filter((s) => !["cours", "lecture"].includes((s.type || "").toLowerCase())).length,
      };
    });
  }, [schedule]);
  const maxLoad = Math.max(1, ...weekLoad.map((w) => w.cours + w.other));
  const dayShort = t("ui.dayShort");

  const presentCount = attendance.filter((a) => a.status === "present").length;
  const joinedEvents = events.filter((e) => (e.registered || []).includes(user?.email)).length;

  const QUICK = [
    { to: "/news",    icon: "news",   label: t("nav.news") },
    { to: "/about",   icon: "info",   label: t("nav.about") },
    { to: "/profile", icon: "user",   label: t("nav.profile") },
    { to: "/events",  icon: "cal",    label: t("nav.events") },
  ];

  return (
    <>
      {showIntro && (
        <div className="overlay" style={{ alignItems: "center", background: "var(--bg)" }}>
          <div style={{ textAlign: "center", animation: "rise .4s ease both" }}>
            <div className="brand-tile" style={{ width: 68, height: 68, borderRadius: 26, fontSize: 28, margin: "0 auto 16px" }}>E</div>
            <p className="h2">{t("roleSelect.hello", { name: firstName })}</p>
            <p className="body" style={{ marginTop: 6 }}>{t("common.loadingWorkspace")}</p>
          </div>
        </div>
      )}

      {/* ── Hero band ────────────────────────────────────────── */}
      <section className="band">
        <div className="spread" style={{ alignItems: "flex-start" }}>
          <div style={{ minWidth: 0, flex: "1 1 320px" }}>
            <span className="tag tag--accent">
              <span className="dot-live dot-live--pulse" />
              {liveSlot ? t("ui.live") : t("ui.upNext")}
            </span>
            <h1 className="h1" style={{ marginTop: 12 }}>
              {liveSlot?.course || nextSlot?.course || `${t(`dashboard.greeting_${d.getHours() < 12 ? "morning" : d.getHours() < 18 ? "afternoon" : "evening"}`)}, ${firstName}.`}
            </h1>
            <p className="body" style={{ marginTop: 6 }}>
              {liveSlot || nextSlot
                ? `${(liveSlot || nextSlot).startTime} – ${(liveSlot || nextSlot).endTime} · ${(liveSlot || nextSlot).room} · ${(liveSlot || nextSlot).professor}`
                : longDate(now, lang)}
            </p>
          </div>
          <div className="row" style={{ flex: "0 0 auto", gap: 8 }}>
            <Link to="/schedule" className="btn btn--accent">
              <Icon name="clock" size={14} /> {t("nav.schedule")}
            </Link>
            {canCreateEvent && (
              <Link to="/events" className="btn btn--ghost"><Icon name="plus" size={14} /> {t("events.createEvent")}</Link>
            )}
            {(isProfessor || isAdministration) && (
              <Link to="/attendance" className="btn btn--ghost"><Icon name="clip" size={14} /> {t("attendance.addRecord")}</Link>
            )}
          </div>
        </div>

        {cd && (
          <div style={{ marginTop: 18, display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <span className="countdown num">{cd}</span>
            <span className="label">{t("ui.startsIn")}</span>
          </div>
        )}
      </section>

      {/* ── Clock + pulse + schedule ─────────────────────────── */}
      <div className="grid grid-side">
        <div className="stack stack--fill">
          <section className="glass card">
            <div className="card-head">
              <div>
                <h3 className="h3">{t("dashboard.todaySchedule")}</h3>
                <p className="meta" style={{ marginTop: 3 }}>
                  {[user?.year, user?.section].filter(Boolean).join(" · ") || t("common.today")}
                </p>
              </div>
              <Link to="/schedule" className="pill">{t("common.viewAll")}</Link>
            </div>
            {loading ? <SkeletonCard lines={3} /> : todaySlots.length === 0 ? (
              <div className="empty"><Icon name="clock" size={26} /><p>{t("dashboard.noClasses")}</p></div>
            ) : (
              <ul className="stack-sm">
                {todaySlots.map((s) => {
                  const live = s === liveSlot;
                  const tone = TONE[(s.type || "").toLowerCase()] || TONE.cours;
                  return (
                    <li key={s._id} className={`lrow${live ? " lrow--hi" : ""}`}>
                      <span className="lrow-bar" style={{ background: tone }} />
                      <span className="lrow-time num">{s.startTime}</span>
                      <span className="lrow-main">
                        <span className="lrow-title">{s.course}</span>
                        <span className="lrow-meta">{s.room} · {s.professor}</span>
                      </span>
                      <span className="tag" style={{ background: `${tone}26`, borderColor: "transparent", color: tone }}>
                        {(s.type || "").toUpperCase()}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="glass card">
            <div className="card-head card-head--tight">
              <h3 className="h3">{t("ui.weekLoad")}</h3>
              <div className="row" style={{ gap: 12 }}>
                <span className="micro" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span className="dot-live" style={{ background: TONE.cours }} />Cours
                </span>
                <span className="micro" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <span className="dot-live" style={{ background: TONE.td }} />TD / TP
                </span>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 132, paddingTop: 8 }}>
              {weekLoad.map((w, i) => (
                <div key={w.dow} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 7 }}>
                  <div style={{ width: "100%", maxWidth: 34, display: "flex", flexDirection: "column", justifyContent: "flex-end", height: 96, gap: 3 }}>
                    {w.other > 0 && <span style={{ height: `${(w.other / maxLoad) * 96}px`, borderRadius: 8, background: TONE.td }} />}
                    {w.cours > 0 && <span style={{ height: `${(w.cours / maxLoad) * 96}px`, borderRadius: 8, background: TONE.cours }} />}
                    {w.cours + w.other === 0 && <span style={{ height: 4, borderRadius: 8, background: "var(--chip)" }} />}
                  </div>
                  <span className="micro">{dayShort?.[i] || ""}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="glass card" style={{ display: "flex", flexDirection: "column" }}>
            <div className="card-head card-head--tight">
              <div>
                <h3 className="h3">{t("ui.facultyNow")}</h3>
                <p className="meta" style={{ marginTop: 3 }}>{t("ui.attendanceSub")}</p>
              </div>
              <Link to="/attendance" className="pill">{t("common.fullBoard")}</Link>
            </div>
            {loading ? <SkeletonCard lines={3} /> : attendance.length === 0 ? (
              <div className="empty" style={{ flex: 1 }}>
                <Icon name="clip" size={24} /><p>{t("dashboard.noAttendance")}</p>
              </div>
            ) : (
              <ul className="stack-sm">
                {attendance.slice(0, 6).map((a) => (
                  <li key={a._id} className="lrow">
                    <span className="avi" style={{
                      background: a.status === "present" ? "#22C55E" : a.status === "delayed" ? "#F59E0B" : "#F04444",
                    }}>
                      {(a.professorName || "?").split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("").toUpperCase()}
                    </span>
                    <span className="lrow-main">
                      <span className="lrow-title">{a.professorName}</span>
                      <span className="lrow-meta num">
                        {[a.course || a.department, a.room, a.startTime && `${a.startTime}–${a.endTime}`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className={`tag ${a.status === "present" ? "tag--green" : a.status === "delayed" ? "tag--amber" : "tag--red"}`}>
                      {a.status === "delayed" && a.delayMinutes
                        ? `${t("attendance.delayed")} +${a.delayMinutes}m`
                        : t(`attendance.${a.status}`)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="stack stack--fill">
          <section className="glass card" style={{ textAlign: "center" }}>
            <AnalogClock now={now} />
            <div className="num" style={{ marginTop: 14, fontSize: 30, fontWeight: 800, letterSpacing: "-1.4px" }}>{clockTime}</div>
            <p className="meta" style={{ marginTop: 2 }}>{longDate(now, lang)}</p>
          </section>

          <section className="glass card">
            <h3 className="h3" style={{ marginBottom: 16 }}>{t("ui.pulse")}</h3>
            <div className="row" style={{ justifyContent: "space-around", gap: 10 }}>
              <Ring value={presentCount} max={Math.max(1, attendance.length)} label={t("ui.stats.faculty")} />
              <Ring value={joinedEvents} max={Math.max(1, events.length)} label={t("ui.stats.events")} />
              <Ring value={lostItems.length} max={Math.max(1, lostItems.length)} label={t("ui.stats.lost")} />
            </div>
          </section>

          <section className="glass card">
            <div className="card-head card-head--tight">
              <h3 className="h3">{t("dashboard.upcomingEvents")}</h3>
              <Link to="/events" className="pill">{t("common.viewAll")}</Link>
            </div>
            {loading ? <SkeletonCard lines={2} /> : events.length === 0 ? (
              <div className="empty"><Icon name="cal" size={24} /><p>{t("dashboard.noEvents")}</p></div>
            ) : (
              <ul className="stack-sm">
                {events.slice(0, 4).map((e) => (
                  <li key={e._id} className="lrow">
                    <span className="itile itile--sm"><Icon name="cal" size={15} /></span>
                    <span className="lrow-main">
                      <span className="lrow-title">{e.title}</span>
                      <span className="lrow-meta num">
                        {e.location} · {new Date(e.datetime).toLocaleString(locale(lang), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* ── Quick nav ────────────────────────────────────────── */}
      <div className="grid grid-4">
        {QUICK.map((q) => (
          <Link key={q.to} to={q.to} className="feature-btn">
            <span className="itile"><Icon name={q.icon} size={17} /></span>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700 }}>{q.label}</span>
            <Icon name="chev" size={14} style={{ color: "var(--txt3)", transform: isRTL ? "scaleX(-1)" : "none" }} />
          </Link>
        ))}
      </div>
    </>
  );
}
