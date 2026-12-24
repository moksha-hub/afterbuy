import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  Plus,
  ArrowRight,
  ArrowUpRight,
  ArrowUUpLeft,
  Clock,
  Bell,
  X,
  Sparkle,
  FileText,
  Package,
  Envelope,
  CheckCircle,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { Parcel, ProductArt } from "./art";
import "@fontsource-variable/geist";
import "./style.css";
const money = (n) => "₹" + n.toLocaleString("en-IN"),
  date = (s) =>
    s
      ? new Date(s + "T00:00:00").toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Unknown";
async function api(path, data, method) {
  const file = data instanceof FormData;
  const res = await fetch("/api/v1/" + path, {
    method: method || (data ? "POST" : "GET"),
    headers: {
      "X-AfterBuy": "1",
      ...(!file && { "Content-Type": "application/json" }),
    },
    body: file ? data : JSON.stringify(data),
  });
  const j = await res.json();
  if (!res.ok)
    throw Error(
      typeof j.detail === "string"
        ? j.detail
        : "Check the details and try again.",
    );
  return j;
}
function App() {
  const [s, set] = useState(),
    [tab, nav] = useState("Overview"),
    [m, modal] = useState(""),
    [id, select] = useState(),
    [search, find] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [answer, reply] = useState(),
    [form, fill] = useState({}),
    [file, upload] = useState(),
    [mail, inbox] = useState(),
    [body, edit] = useState("");
  const reload = () => api("state").then(set);
  async function run(fn) {
    wait(true);
    warn("");
    try {
      await fn();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run(reload);
    const t = setInterval(() => reload().catch(() => {}), 60000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape" && !busy) modal("");
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [busy]);
  function open(mode) {
    warn("");
    modal(mode);
    if (mode === "Add purchase") {
      fill({});
      upload(null);
      inbox(null);
    }
  }
  if (!s) return <main>{error || "Opening vault…"}</main>;
  const { products, claims, dates, today } = s,
    p = products.find((x) => x.id === id),
    c = claims.find((x) => x.pid === id && x.status !== "Closed");
  const active = claims.filter((x) => x.status !== "Closed"),
    covered = products.filter((x) => x.warranty >= today),
    home = tab === "Overview";
  function detail(pid) {
    select(pid);
    edit(active.find((x) => x.pid === pid)?.body || "");
    open("Purchase details");
  }
  function go(x) {
    nav(x);
    find("");
    open("");
  }
  const fields = {
    name: "Product",
    store: "Store",
    price: "Price in INR",
    bought: "Purchase date",
    returns: "Return by",
    warranty: "Warranty until",
  };
  function submit(fn) {
    return (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.currentTarget));
      run(() => fn(d));
    };
  }
  function action(action) {
    run(async () => {
      await api("claims/" + c.id, { action, body });
      await reload();
      if (action === "close") open("");
    });
  }
  const days = (d) => {
    const n = (Date.parse(d) - Date.parse(today)) / 86400000;
    return n < 0
      ? "Overdue"
      : n === 0
        ? "Today"
        : n === 1
          ? "Tomorrow"
          : n + " days";
  };
  const list = products.filter((x) =>
    (x.name + " " + x.store).toLowerCase().includes(search.toLowerCase()),
  );
  const mode = s.ai
    ? "AI enabled · Selected data goes to OpenAI"
    : "Local rules · AI key not configured";
  return (
    <>
      <header>
        <div className="bar">
          <strong className="logo">
            <ShieldCheck size={32} weight="fill" />
            AfterBuy
          </strong>
          <nav>
            {["Overview", "Purchases", "Claims", "Activity"].map((x) => (
              <button
                key={x}
                className={tab === x ? "on" : ""}
                onClick={() => go(x)}
              >
                {x}
              </button>
            ))}
          </nav>
          <button
            aria-label="Reminders"
            className="bell"
            onClick={() => open("Upcoming")}
          >
            <Bell size={23} />
            {dates.length > 0 && <i />}
          </button>
          <button
            className="avatar"
            aria-label="Settings"
            onClick={() => open("Settings")}
          >
            M
          </button>
        </div>
      </header>
      <main>
        <div className="row title">
          <h1>{home ? "Your overview" : tab}</h1>
          <button className="primary" onClick={() => open("Add purchase")}>
            <Plus size={18} />
            Add purchase
          </button>
        </div>
        {home && (
          <section className="hero">
            <Parcel />
            <div className="relative">
              <div className="flex items-center gap-2 text-sm">
                <ShieldCheck size={20} />
                Total purchase value
              </div>
              <div className="amount">
                {money(products.reduce((a, b) => a + b.price, 0))}
              </div>
              <div className="stats">
                {[
                  [products.length, "Purchases"],
                  [covered.length, "Under warranty"],
                  [active.length, "Open claims"],
                ].map(([n, label]) => (
                  <div key={label}>
                    <b>{n}</b>
                    {label}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
        <div className={home ? "columns" : ""}>
          {(home || tab === "Purchases") && (
            <section>
              <div className="row section">
                <h2>{home ? "Recent purchases" : "All purchases"}</h2>
                {home ? (
                  <button className="link" onClick={() => go("Purchases")}>
                    View all <ArrowRight />
                  </button>
                ) : (
                  <label className="search">
                    <MagnifyingGlass />
                    <input
                      placeholder="Search purchases"
                      value={search}
                      onChange={(e) => find(e.target.value)}
                    />
                  </label>
                )}
              </div>
              <div className="panel">
                {(home ? list.slice(0, 4) : list).map((x) => (
                  <button
                    key={x.id}
                    className="product"
                    onClick={() => detail(x.id)}
                  >
                    <ProductArt type={x.icon} />
                    <span className="grow">
                      <b>{x.name}</b>
                      <small>
                        {x.store} · {date(x.bought)}
                      </small>
                    </span>
                    <span className="right">
                      <b>{money(x.price)}</b>
                      <small className={x.warranty >= today ? "green" : ""}>
                        {x.warranty >= today
                          ? "Under warranty"
                          : x.returns >= today
                            ? "Return window open"
                            : x.warranty
                              ? "Warranty ended"
                              : "No warranty date"}
                      </small>
                    </span>
                  </button>
                ))}
                {!list.length && <p>No purchases found.</p>}
              </div>
              {products.some((x) => x.sample) && (
                <button className="muted mt-4" onClick={() => open("Settings")}>
                  Includes sample purchases · Manage
                </button>
              )}
            </section>
          )}
          {home && (
            <aside>
              <div className="row section">
                <h2>Upcoming</h2>
                <button className="link" onClick={() => open("Upcoming")}>
                  View all <ArrowRight />
                </button>
              </div>
              <div className="panel">{timeline(dates.slice(0, 3))}</div>
              <button className="agent" onClick={() => open("Ask AfterBuy")}>
                <Sparkle weight="fill" size={23} />
                <span className="grow">
                  <b>Ask AfterBuy</b>
                  <small>Check coverage or find a deadline</small>
                </span>
                <ArrowUpRight size={20} />
              </button>
            </aside>
          )}
        </div>
        {tab === "Claims" && (
          <div className="panel">
            {claims.map((x) => (
              <button
                key={x.id}
                className="product"
                onClick={() => {
                  if (x.status === "Closed") {
                    edit(x.body);
                    open("Closed claim");
                  } else detail(x.pid);
                }}
              >
                <FileText size={26} />
                <span className="grow">
                  {x.name}
                  <small>
                    {x.category} · #{x.id}
                  </small>
                </span>
                {x.status}
              </button>
            ))}
            {!claims.length && (
              <p>Open a purchase to start a return or warranty claim.</p>
            )}
          </div>
        )}
        {tab === "Activity" && (
          <div className="panel">
            {s.events.map((x) => (
              <p key={x.id}>
                {x.message}
                <small>{x.stamp} UTC</small>
              </p>
            ))}
            {!s.events.length && <p>No activity yet.</p>}
          </div>
        )}
      </main>
      {m && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (!busy && e.target === e.currentTarget) open("");
          }}
        >
          <article role="dialog" aria-modal="true" aria-label={m}>
            <div className="row mb-5">
              <h2>{m}</h2>
              <button
                disabled={busy}
                aria-label="Close"
                onClick={() => open("")}
              >
                <X size={22} />
              </button>
            </div>
            <fieldset disabled={busy}>
              {m === "Upcoming" && timeline(dates)}
              {m === "Settings" && (
                <>
                  <p>{mode}</p>
                  <p>
                    Gmail {s.gmail ? "connected" : "offline"} · Read-only
                    receipt import
                  </p>
                  <p>
                    Local vault · INR · Reminders refresh every minute while the
                    server runs.
                  </p>
                  {products.some((x) => x.sample) && (
                    <button
                      className="secondary"
                      onClick={() => {
                        if (
                          confirm(
                            "Remove all sample purchases and their claims?",
                          )
                        )
                          run(async () => {
                            await api("samples", null, "DELETE");
                            await reload();
                            open("");
                          });
                      }}
                    >
                      Remove sample purchases
                    </button>
                  )}
                </>
              )}
              {m === "Add purchase" && (
                <>
                  <small>{mode}</small>
                  <label className="block my-4">
                    Import PDF or text receipt
                    <input
                      type="file"
                      accept=".pdf,.txt"
                      onChange={(e) => {
                        const f = e.target.files[0];
                        upload(f);
                        if (f)
                          run(async () => {
                            if (f.size > 5000000) {
                              upload(null);
                              throw Error("Choose a file under 5 MB.");
                            }
                            const d = new FormData();
                            d.append("file", f);
                            fill(await api("extract", d));
                          });
                      }}
                    />
                  </label>
                  {s.gmail && (
                    <button
                      className="secondary"
                      onClick={() => run(async () => inbox(await api("gmail")))}
                    >
                      <Envelope />
                      Find Gmail receipts
                    </button>
                  )}
                  {mail &&
                    (!mail.length
                      ? "No recent receipts"
                      : mail.map((x) => (
                          <button
                            className="product"
                            key={x.id}
                            onClick={() =>
                              run(async () => {
                                fill({
                                  ...(await api("gmail/" + x.id)),
                                  source: x.id,
                                });
                                upload(null);
                                inbox(null);
                              })
                            }
                          >
                            {x.title}
                          </button>
                        )))}
                  <form
                    onSubmit={submit(async (d) => {
                      const a = await api("products", {
                        ...d,
                        source: form.source,
                        returns: d.returns || null,
                        warranty: d.warranty || null,
                      });
                      if (file) {
                        const f = new FormData();
                        f.append("file", file);
                        await api("products/" + a.id + "/receipt", f);
                      }
                      await reload();
                      detail(a.id);
                    })}
                  >
                    <small>
                      Verify the details or enter them manually. Deadline dates
                      are optional.
                    </small>
                    <div className="grid grid-cols-2 gap-3 my-4">
                      {Object.entries(fields).map(([k, v], i) => (
                        <label key={k}>
                          {v}
                          <input
                            name={k}
                            required={i < 4}
                            type={i > 2 ? "date" : i === 2 ? "number" : "text"}
                            step={i === 2 ? ".01" : undefined}
                            value={form[k] ?? ""}
                            onChange={(e) =>
                              fill({ ...form, [k]: e.target.value })
                            }
                          />
                        </label>
                      ))}
                    </div>
                    <button className="primary">Save purchase</button>
                  </form>
                </>
              )}
              {m === "Purchase details" && p && (
                <>
                  <div className="product">
                    <ProductArt type={p.icon} />
                    <div>
                      <b>{p.name}</b>
                      <small>
                        {p.store} · {money(p.price)}{" "}
                        {p.sample ? "· Sample" : ""}
                      </small>
                    </div>
                  </div>
                  {["bought", "returns", "warranty"].map((k) => (
                    <div className="row my-3" key={k}>
                      {fields[k]}
                      <b>{date(p[k])}</b>
                    </div>
                  ))}
                  {!!p.attached && (
                    <a
                      className="link"
                      href={"/api/v1/products/" + id + "/receipt"}
                    >
                      Download receipt
                    </a>
                  )}
                  <hr className="my-5 border-neutral-200" />
                  {!c ? (
                    <form
                      onSubmit={submit(async (d) => {
                        const a = await api("products/" + id + "/claims", d);
                        const j = await api("state");
                        set(j);
                        edit(j.claims.find((x) => x.id === a.id).body);
                      })}
                    >
                      <h3>Start a claim</h3>
                      <small>{mode}</small>
                      <select name="category">
                        <option value="Auto">Choose for me</option>
                        <option>Warranty</option>
                        <option>Return</option>
                      </select>
                      <textarea
                        name="issue"
                        placeholder="What happened?"
                        required
                        maxLength="1600"
                      />
                      <button className="primary">
                        <Sparkle />
                        Prepare draft
                      </button>
                    </form>
                  ) : (
                    <>
                      <h3>
                        {c.category} · {c.status}
                      </h3>
                      <small>{c.engine}</small>
                      <textarea
                        className="draft"
                        value={body}
                        readOnly={c.status !== "Review"}
                        onChange={(e) => edit(e.target.value)}
                      />
                      {c.status === "Review" ? (
                        <>
                          <small>
                            Check the terms and edit before approval. Approval
                            does not send email.
                          </small>
                          <button
                            className="primary mt-3"
                            onClick={() => action("approve")}
                          >
                            Approve draft
                          </button>
                        </>
                      ) : (
                        <>
                          {c.due && <p>Follow up by {date(c.due)}</p>}
                          <a
                            className="link"
                            href={
                              "mailto:?subject=" +
                              encodeURIComponent(
                                c.category + " request for " + p.name,
                              ) +
                              "&body=" +
                              encodeURIComponent(body)
                            }
                          >
                            Open email app <ArrowUpRight />
                          </a>
                          <small>
                            Enter the verified support address and attach proof
                            yourself.
                          </small>
                          <button
                            className="primary mt-4"
                            onClick={() => action(c.due ? "snooze" : "sent")}
                          >
                            {c.due ? "Remind in 3 days" : "Mark as sent"}
                          </button>
                        </>
                      )}
                      <button
                        className="secondary"
                        onClick={() => action("close")}
                      >
                        Close claim
                      </button>
                    </>
                  )}
                </>
              )}
              {m === "Closed claim" && (
                <p className="whitespace-pre-wrap">{body}</p>
              )}
              {m === "Ask AfterBuy" && (
                <form
                  onSubmit={submit(async (d) => reply(await api("ask", d)))}
                >
                  <small>{mode}</small>
                  <textarea
                    required
                    name="issue"
                    placeholder="Which deadlines are coming up?"
                  />
                  <button className="primary">
                    Ask AfterBuy <ArrowRight />
                  </button>
                  {answer && (
                    <p className="whitespace-pre-wrap">
                      {answer.answer}
                      <small>MCP · {answer.tool}</small>
                    </p>
                  )}
                </form>
              )}
            </fieldset>
            {busy && <p>Working…</p>}
            {error && (
              <p role="alert" className="text-red-700">
                {error}
              </p>
            )}
          </article>
        </div>
      )}
    </>
  );
  function timeline(items) {
    return items.length ? (
      items.map((x) => {
        const I =
          x.label === "Return"
            ? ArrowUUpLeft
            : x.label === "Warranty"
              ? ShieldCheck
              : Clock;
        return (
          <button
            className="product event"
            key={x.pid + x.label}
            onClick={() => detail(x.pid)}
          >
            <span className={"symbol " + x.label}>
              <I size={21} />
            </span>
            <span className="grow">
              <b>{x.label === "Follow-up" ? x.label : x.label + " ends"}</b>
              <small>{x.name}</small>
            </span>
            <strong>{days(x.date)}</strong>
          </button>
        );
      })
    ) : (
      <p>Nothing due within 30 days.</p>
    );
  }
}
createRoot(document.querySelector("#root")).render(<App />);
