"use client";
import { useState, useRef, useEffect } from "react";
import {
  LockKeyhole,
  Play,
  Folder,
  UsersRound,
  UserRound,
  Workflow,
  BriefcaseBusiness,
  Quote,
  CircleHelp,
  Mail,
  Network,
  PanelsTopLeft,
  Palette,
  RotateCcw,
  Search,
  LogOut,
  ArrowUpRight,
  Film,
  ScanLine,
  CloudUpload,
  ChevronDown,
  ChevronUp,
  Trash2,
  Plus,
  Check,
  Eye,
  EyeOff,
  Menu,
  X,
  Inbox,
  ChartNoAxesCombined,
  HandHeart,
  MonitorPlay,
} from "lucide-react";
import {
  defaultAppearance,
  item,
  type Content,
  type Entry,
  type Key,
} from "@/lib/content";
import "./editor.css";
import FramePicker from "./FramePicker";
import { Activity } from "./Activity";
const tabs = [
  ["analytics", "Analytics", ChartNoAxesCombined],
  ["inbox", "Inquiries", Inbox],
  ["intro", "Intro & showreel", Play],
  ["projects", "Projects", Folder],
  ["clients", "Clients", UsersRound],
  ["profile", "Profile", UserRound],
  ["process", "Process", Workflow],
  ["services", "Services", BriefcaseBusiness],
  ["recent", "Recent work", MonitorPlay],
  ["benefits", "Benefits", HandHeart],
  ["testimonials", "Testimonials", Quote],
  ["faq", "FAQ", CircleHelp],
  ["contact", "Contact", Mail],
  ["navigation", "Navigation", Network],
  ["order", "Page layout", PanelsTopLeft],
  ["appearance", "Appearance", Palette],
  ["seo", "SEO", Search],
] as const;
type Tab = (typeof tabs)[number][0];
const label = (tab: Tab) => tabs.find((t) => t[0] === tab)![1];
async function api(action: string, data?: unknown) {
  const result = await fetch("/api/admin/" + action, {
    method: "POST",
    headers: { "X-GM": "editor", "Content-Type": "application/json" },
    body: JSON.stringify(data || {}),
  });
  const body = await result.json();
  if (!result.ok) throw Error(body.error || "Request failed");
  return body;
}
async function upload(
  file: File,
  progress: (n: number) => void,
): Promise<string> {
  const { local, cloud, ...signed } = await api("authorize");
  const form = new FormData();
  for (const [key, v] of Object.entries(signed)) form.append(key, String(v));
  form.append("file", file);
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(
      "POST",
      local
        ? "/api/admin/upload"
        : "https://api.cloudinary.com/v1_1/" + cloud + "/auto/upload",
    );
    if (local) request.setRequestHeader("X-GM", "editor");
    request.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((100 * e.loaded) / e.total));
    };
    request.responseType = "json";
    request.onload = () => {
      const b = request.response;
      if (
        request.status >= 200 &&
        request.status < 300 &&
        (b?.secure_url || b?.url)
      )
        resolve(b.secure_url || b.url);
      else
        reject(
          Error(
            b?.error?.message ||
              b?.error ||
              "Upload failed. Check file size and type.",
          ),
        );
    };
    request.onerror = () =>
      reject(Error("Upload interrupted. Please try again."));
    request.send(local ? file : form);
  });
}
function FilePicker({
  name,
  video,
  value,
  change,
  hero,
  busy,
  frameSource,
}: {
  name: string;
  video: boolean;
  value: string;
  change: (v: string) => void;
  hero?: boolean;
  busy: (b: boolean) => void;
  frameSource?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [picking, setPicking] = useState(false);
  async function useCover(file: File, report: (n: number) => void) {
    busy(true);
    try {
      change(await upload(file, report));
      setPicking(false);
    } finally {
      busy(false);
    }
  }
  async function choose(file?: File) {
    setDrag(false);
    if (!file || progress !== null) return;
    if (!file.type.startsWith(video ? "video/" : "image/"))
      return setError("Choose a " + (video ? "video" : "picture") + " file.");
    setError("");
    busy(true);
    setProgress(0);
    try {
      change(await upload(file, setProgress));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
      busy(false);
    }
  }
  return (
    <div className={"picker " + (hero ? "hero-picker" : "")}>
      <input
        hidden
        ref={input}
        type="file"
        aria-label={name}
        accept={
          video
            ? "video/mp4,video/webm,video/quicktime"
            : "image/png,image/jpeg,image/gif,image/webp,image/avif"
        }
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {hero && value && (
        <video
          className="admin-video"
          src={value}
          muted
          playsInline
          controls
          preload="metadata"
        />
      )}
      <div
        className={frameSource ? "file-line cover-line" : "file-line"}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          choose(e.dataTransfer.files[0]);
        }}
      >
        {video ? (
          <Film />
        ) : value ? (
          <img src={value} alt="" />
        ) : (
          <CloudUpload />
        )}
        <span title={value}>
          {hero && value ? value.split("/").pop() : name}
        </span>
        {frameSource && (
          <button
            type="button"
            className="pick-frame"
            onClick={() => {
              document.querySelector<HTMLVideoElement>(".admin-video")?.pause();
              setError("");
              setPicking(true);
            }}
          >
            <ScanLine size={16} /> Choose from video
          </button>
        )}
        <button type="button" onClick={() => input.current?.click()}>
          {value ? "Replace" : "Upload"} {video ? "video" : "image"}
        </button>
        {value && !hero && (
          <button
            type="button"
            title={"Clear " + name}
            className="clear-file"
            aria-label={"Clear " + name}
            onClick={() => change("")}
          >
            <X size={15} />
          </button>
        )}
      </div>
      {picking && frameSource && (
        <FramePicker
          src={frameSource}
          name={name}
          onUse={useCover}
          onCancel={() => setPicking(false)}
        />
      )}
      {hero && (
        <div
          className={"drop " + (drag ? "over" : "")}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            choose(e.dataTransfer.files[0]);
          }}
        >
          <CloudUpload size={36} strokeWidth={1.4} />
          Drop a video here
          <button type="button" onClick={() => input.current?.click()}>
            Choose from computer
          </button>
        </div>
      )}
      {progress !== null && <p>Uploading {progress}%</p>}
      {error && <p className="error">{error}</p>}
    </div>
  );
}
function Login({ configured }: { configured: boolean }) {
  const [error, message] = useState("");
  return (
    <main className="gm login">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          message("");
          const password = new FormData(e.currentTarget).get("password");
          try {
            await api("login", { password });
            location.reload();
          } catch (e) {
            message((e as Error).message);
          }
        }}
      >
        <b className="wordmark">GM</b>
        <h1>Graftmotion</h1>
        <p>
          <LockKeyhole size={16} /> Private admin
        </p>
        {configured ? (
          <>
            <label>
              Password
              <input
                name="password"
                required
                type="password"
                autoComplete="current-password"
              />
            </label>
            <button className="orange">
              Sign in <ArrowUpRight size={18} />
            </button>
          </>
        ) : (
          <p>Administrator access has not been configured.</p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <a href="/">Back to portfolio</a>
      </form>
    </main>
  );
}
type Path = (number | string)[];
function at(root: unknown, path: Path): any {
  return path.reduce<any>((v, k) => v[k], root);
}
export default function Editor({
  initial,
  configured,
}: {
  initial: Content | null;
  configured: boolean;
}) {
  const [data, update] = useState(initial);
  const [tab, go] = useState<Tab>("intro");
  const [dirty, setDirty] = useState(false);
  const [beforeReset, rememberAppearance] = useState<
    Content["appearance"] | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [message, status] = useState("");
  const [error, warn] = useState("");
  const [menu, toggle] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  if (!data) return <Login configured={configured} />;
  const d = data;
  function set(path: Path, value: unknown) {
    if (path[0] === "appearance" && path.length > 1) rememberAppearance(null);
    update((prev) => {
      const next = structuredClone(prev!);
      at(next, path.slice(0, -1))[path.at(-1)!] = value;
      if (path.join(".") === "intro.video") next.intro.poster = "";
      return next;
    });
    status("");
    setDirty(true);
    warn("");
  }
  async function save(publish = false, preview = false) {
    setBusy(true);
    warn("");
    try {
      await api(publish ? "publish" : "save", d);
      rememberAppearance(null);
      status(publish ? "Published" : "Draft saved");
      setDirty(false);
      if (preview) window.setTimeout(() => location.assign("/preview"), 80);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const field = (
    path: Path,
    name: string,
    kind = "text",
    choices: string[] = [],
  ) => {
    const val = at(d, path);
    const edit = (value: unknown) => set(path, value);
    const key = path.join(".");
    if (["image", "video", "hero"].includes(kind))
      return (
        <FilePicker
          name={name}
          key={key}
          video={kind !== "image"}
          hero={kind === "hero"}
          frameSource={
            key === "intro.poster"
              ? d.intro.video
              : path[1] === "projects" && path.at(-1) === "image"
                ? at(d, path.slice(0, -1)).video
                : undefined
          }
          change={edit}
          value={val}
          busy={setBusy}
        />
      );
    if (kind === "switch")
      return (
        <label className="switch" key={key}>
          {name}
          <input
            type="checkbox"
            checked={val}
            onChange={(e) => edit(e.target.checked)}
          />
        </label>
      );
    return (
      <label key={key}>
        {name}
        {kind === "range"
          ? " · " +
            val +
            (key.endsWith(".glow") || key.endsWith(".skyStrength")
              ? "%"
              : key.endsWith(".speed")
                ? " ms"
                : " px")
          : ""}
        {kind === "area" ? (
          <textarea
            value={val}
            rows={3}
            onChange={(e) => edit(e.target.value)}
          />
        ) : kind === "select" ? (
          <div className="segment">
            {choices.map((v) => (
              <button
                type="button"
                key={v}
                aria-pressed={val === v}
                onClick={() => edit(v)}
              >
                {v}
              </button>
            ))}
          </div>
        ) : (
          <input
            type={kind}
            min={key === "appearance.speed" ? 150 : 0}
            max={
              key === "appearance.speed"
                ? 900
                : key === "appearance.glow" || key === "appearance.skyStrength"
                  ? 100
                  : 60
            }
            step={key === "appearance.speed" ? 10 : undefined}
            value={val}
            onChange={(e) =>
              edit(kind === "range" ? Number(e.target.value) : e.target.value)
            }
          />
        )}
      </label>
    );
  };
  const f = (key: string, name: string, kind?: string, choices?: string[]) =>
    field([tab, key], name, kind, choices);
  function arrows(path: Path, index: number) {
    const arr = at(d, path) as unknown[];
    function move(by: number) {
      const copy = [...arr];
      copy.splice(index + by, 0, ...copy.splice(index, 1));
      set(path, copy);
    }
    return (
      <>
        <button
          type="button"
          aria-label="Move up"
          disabled={!index}
          onClick={() => move(-1)}
        >
          <ChevronUp />
        </button>
        <button
          type="button"
          aria-label="Move down"
          disabled={index === arr.length - 1}
          onClick={() => move(1)}
        >
          <ChevronDown />
        </button>
      </>
    );
  }
  function list(
    path: Path,
    singular: string,
    keys: Partial<Record<keyof Entry, string>>,
  ) {
    const items = at(d, path) as Entry[];
    const newestFirst = path[1] === "projects";
    const addButton = (
      <button
        className="add"
        type="button"
        onClick={() =>
          set(path, newestFirst ? [item(), ...items] : [...items, item()])
        }
      >
        <Plus /> Add {singular.toLowerCase()}
      </button>
    );
    return (
      <div className="list">
        {newestFirst && addButton}
        {items.map((it, index) => {
          const base = [...path, index];
          return (
            <div className="list-item" key={index}>
              <div className="tools">
                <b>{it.title || singular + " " + (index + 1)}</b>
                {arrows(path, index)}
                <button
                  type="button"
                  title={it.hidden ? "Show" : "Hide"}
                  onClick={() => set([...base, "hidden"], !it.hidden)}
                >
                  {it.hidden ? <EyeOff /> : <Eye />}
                </button>
                <button
                  type="button"
                  title="Remove"
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this " +
                          singular.toLowerCase() +
                          " from the draft?",
                      )
                    )
                      set(
                        path,
                        items.filter((_, j) => index !== j),
                      );
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              {Object.entries(keys).map(([k, title]) =>
                field(
                  [...base, k],
                  title,
                  k === "image" || k === "video"
                    ? k
                    : k === "description"
                      ? "area"
                      : "text",
                ),
              )}
            </div>
          );
        })}
        {!newestFirst && addButton}
      </div>
    );
  }
  function panel() {
    switch (tab) {
      case "analytics":
      case "inbox":
        return (
          <>
            <Activity kind={tab} api={api} />
            {tab === "analytics" &&
              field(
                ["studio", "analytics"],
                "Collect anonymous playback and page counts",
                "switch",
              )}
          </>
        );
      case "intro":
        return (
          <div className="columns">
            <div>
              <h2>Showreel</h2>
              {f("video", "Showreel", "hero")}
              <div className="fixed-options">
                <span>
                  <Check /> Autoplay
                </span>
                <span>
                  <Check /> Muted start
                </span>
                <span>
                  <Check /> Loop
                </span>
              </div>
              {f("poster", "Poster", "image")}
              <p className="muted">
                Upload an MP4 or WebM, then choose a poster from the video or
                upload an image. Only the sound button appears on the public
                reel.
              </p>
              <h2>Floating cards</h2>
              {f("note1", "First note", "area")}
              {f("credit1", "First label")}
              {f("note2", "Second note", "area")}
              {f("credit2", "Second label")}
            </div>
            <div>
              <h2>Introduction</h2>
              {f("role", "Role")}
              {f("headline", "Headline")}
              {f("emphasis", "Highlighted text")}
              {f("description", "Description", "area")}
              {f("alignment", "Alignment", "select", ["Left", "Center"])}
              <hr />
              <h2>Buttons</h2>
              {f("primary", "Projects button")}
              {f("primaryLink", "Projects link")}
              {f("secondary", "Contact button")}
              {f("secondaryLink", "Contact link")}
            </div>
          </div>
        );
      case "navigation":
        return (
          <>
            {f("brand", "Site name")}
            {f("logo", "Logo", "image")}
            {f("cta", "Action button")}
            {field(
              ["studio", "useFormLink"],
              "Open the project form from this button when enabled",
              "switch",
            )}
            {f("link", "Action link when the form is off")}
            {list(["navigation", "links"], "Link", {
              title: "Label",
              link: "Destination",
            })}
          </>
        );
      case "seo":
        return (
          <>
            {f("title", "Page title")}
            {f("description", "Search description", "area")}
            {f("image", "Sharing image", "image")}
          </>
        );
      case "order":
        return (
          <>
            <p className="muted">
              The introduction and showreel stay first. Use the arrows to
              reorder the sections below. Empty collections are hidden
              automatically.
            </p>
            {d.order.map((id, j) => (
              <div className="tools" key={id}>
                <b>{label(id)}</b>
                {arrows(["order"], j)}
                <button
                  title={d.sections[id].hidden ? "Show" : "Hide"}
                  onClick={() =>
                    set(["sections", id, "hidden"], !d.sections[id].hidden)
                  }
                >
                  {d.sections[id].hidden ? <EyeOff /> : <Eye />}
                </button>
              </div>
            ))}
          </>
        );
      case "appearance": {
        const isDefault = (
          Object.keys(defaultAppearance) as (keyof Content["appearance"])[]
        ).every((key) => d.appearance[key] === defaultAppearance[key]);
        return (
          <>
            <div className="appearance-reset">
              <p className="muted" aria-live="polite">
                {beforeReset
                  ? "Original appearance restored. Publish to apply it to the site."
                  : "Restore the original colors, background, font, blur and effects."}
              </p>
              <button
                type="button"
                disabled={isDefault && !beforeReset}
                onClick={() => {
                  rememberAppearance(beforeReset ? null : d.appearance);
                  set(["appearance"], beforeReset ?? { ...defaultAppearance });
                }}
              >
                <RotateCcw size={16} aria-hidden="true" />
                {beforeReset ? "Undo reset" : "Reset appearance"}
              </button>
            </div>
            {f("background", "Hero background", "image")}
            {f("font", "Heading font", "select", [
              "Satoshi",
              "Inter",
              "Manrope",
            ])}
            {f("base", "Page background", "color")}
            {f("heading", "Headings", "color")}
            {f("accent", "Heading accent", "color")}
            {f("body", "Body text", "color")}
            {f("blur", "Glass blur", "range")}
            {f("animation", "Motion effects", "switch")}
            {f("cursor", "Following cursors & glow", "switch")}
            {f(
              "interactiveGlass",
              "Magnetic buttons & glass highlights",
              "switch",
            )}
            {f("hoverPreviews", "Muted project previews on hover", "switch")}
            {f("liquidNav", "Liquid glass navigation", "switch")}
            {f("expansion", "Expand from project cover", "switch")}
            {f("glow", "Ambient video glow", "range")}
            {f("skyStrength", "Starlight and background glow", "range")}
            {f("skyTint", "Sky tint", "color")}
            {f("speed", "Transition duration", "range")}
            <p className="muted">
              Set either glow to zero to turn it off. Visitors with reduced
              motion see a still sky.
            </p>
            <p className="muted">
              On this browser only ·{" "}
              <a
                style={{ textDecoration: "underline" }}
                href="/#motion=on"
                target="_blank"
                rel="noreferrer"
              >
                Enable full motion
              </a>{" "}
              /{" "}
              <a
                style={{ textDecoration: "underline" }}
                href="/#motion=system"
                target="_blank"
                rel="noreferrer"
              >
                Use system setting
              </a>
            </p>
            {f("mono", "Monochrome covers", "switch")}
          </>
        );
      }
      case "clients":
        return list(["sections", "profile", "items"], "Client", {
          title: "Name",
          meta: "Project or year",
          image: "Logo",
        });
      default: {
        const key = tab;
        const head = (k: string, name: string, kind?: string) =>
          field(["sections", key, k], name, kind);
        const common = { title: "Title", description: "Description" };
        const props: Partial<
          Record<Key, [string, Partial<Record<keyof Entry, string>>]>
        > = {
          projects: [
            "Project",
            {
              ...common,
              meta: "Category",
              video: "Project video",
              image: "Cover",
              link: "External link (optional)",
            },
          ],
          process: ["Step", common],
          services: ["Service", { ...common, image: "Example" }],
          benefits: ["Benefit", common],
          testimonials: [
            "Review",
            {
              title: "Client",
              description: "Quote",
              meta: "Role or company",
              image: "Photo",
            },
          ],
          faq: ["Question", { title: "Question", description: "Answer" }],
          contact: ["Contact note", common],
        };
        const config = props[key];
        return (
          <>
            {head("badge", "Section label")}
            {head("title", "Title")}
            {head("emphasis", "Highlighted text")}
            {head("description", "Description", "area")}
            {tab === "projects" && (
              <>
                {field(["gallery", "more"], "Expand button")}
                {field(["gallery", "less"], "Collapse button")}
                <p className="muted">
                  New projects go first. The homepage shows the first six
                  visible projects under the showreel. Use the arrows to change
                  their order.
                </p>
              </>
            )}
            {tab === "profile" && (
              <>
                {f("name", "Name")}
                {f("portrait", "Profile photo", "image")}
                {f("role", "Role")}
                {field(
                  ["studio", "availability"],
                  "Availability indicator",
                  "select",
                  ["Available", "Booked", "Hidden"],
                )}
                {f("status", "Custom availability text (optional)")}
                {f("bio", "Bio", "area")}
                {f("skills", "Skills, separated by commas", "area")}
                {f("button", "Contact button")}
              </>
            )}
            {tab === "contact" && (
              <>
                <h2>Project inquiries</h2>
                {field(
                  ["studio", "inquiry"],
                  "Show a project form instead of the contact banner",
                  "switch",
                )}
                {field(["studio", "formTitle"], "Form title")}
                {field(["studio", "submit"], "Send button")}
                {field(["studio", "success"], "Confirmation message", "area")}
                <p className="muted">
                  Briefs go to Inquiries in this admin. Project types come from
                  Services. Change the availability indicator in Profile.
                </p>
                <hr />
                {f("email", "Email")}
                {f("emailButton", "Email label")}
                {f("social", "Social link")}
                {f("socialButton", "Social label")}
                {f("banner", "Banner", "image")}
                {f("copyright", "Copyright name")}
              </>
            )}
            {tab === "recent" && (
              <p>
                The first two visible projects appear here. Change their order
                in Projects.
              </p>
            )}
            {config && list(["sections", key, "items"], ...config)}
          </>
        );
      }
    }
  }
  return (
    <main className={"gm editor " + (menu ? "open" : "")}>
      <aside>
        <div>
          <b className="wordmark">GM</b> Graftmotion
          <button className="mobile" onClick={() => toggle(false)}>
            <X />
          </button>
        </div>
        <p>
          <LockKeyhole size={15} /> Private admin
        </p>
        <nav>
          {tabs.map(([id, name, Icon], j) => (
            <div key={id}>
              {(j === 0 || id === "intro" || id === "navigation") && (
                <h4>
                  {j === 0 ? "Studio" : id === "intro" ? "Content" : "Site"}
                </h4>
              )}
              <button
                disabled={busy}
                aria-current={tab === id}
                onClick={() => {
                  go(id);
                  toggle(false);
                  window.scrollTo(0, 0);
                }}
              >
                <Icon size={18} />
                {name}
              </button>
            </div>
          ))}
        </nav>
        <div className="account">
          <i>M</i> Mahmoud{" "}
          <button
            aria-label="Sign out"
            disabled={busy}
            onClick={async () => {
              if (!dirty || confirm("Discard unsaved changes and sign out?")) {
                await api("logout");
                setDirty(false);
                setTimeout(() => location.reload(), 80);
              }
            }}
          >
            <LogOut size={19} />
          </button>
        </div>
      </aside>
      <section>
        <header>
          <button className="mobile" onClick={() => toggle(true)}>
            <Menu />
          </button>
          <h1>{label(tab)}</h1>
          <span aria-live="polite">{dirty ? "Unsaved" : message}</span>
          <button disabled={busy} onClick={() => save()}>
            Save draft
          </button>
          <button disabled={busy} onClick={() => save(false, true)}>
            Preview <ArrowUpRight size={16} />
          </button>
          <button className="orange" disabled={busy} onClick={() => save(true)}>
            Publish
          </button>
        </header>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <fieldset
          disabled={busy}
          key={tab}
          className={tab === "intro" || tab === "analytics" ? "" : "narrow"}
        >
          {panel()}
        </fieldset>
      </section>
    </main>
  );
}
