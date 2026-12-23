"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Sparkles,
  Plus,
  X,
  Send,
  Layers,
  Clapperboard,
  PackageCheck,
  Monitor,
  Boxes,
  Type,
  PanelsTopLeft,
  Check,
  Mail,
  AtSign,
  Menu,
} from "lucide-react";
import { motion } from "motion/react";
import type { Content, Entry, Section, Key } from "@/lib/content";
import "./portfolio.css";
import { canHover, MouseEffects, NoteCursor } from "./MouseEffects";
import { GlassLinks, Glow, Inquiry, usePlayback, useVisits } from "./Studio";

const live = (items: Entry[]) => items.filter((i) => !i.hidden);
function Heading({ s }: { s: Section }) {
  return (
    <div className="heading">
      {s.badge && <span className="badge">{s.badge}</span>}
      <h2>
        {s.title}
        <span>{s.emphasis}</span>
      </h2>
      {s.description && <p>{s.description}</p>}
    </div>
  );
}
function Showreel({
  intro,
  viewingProject,
  glow,
}: {
  intro: Content["intro"];
  viewingProject: boolean;
  glow: number;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (viewingProject && ref.current) {
      ref.current.muted = true;
      setMuted(true);
    }
  }, [viewingProject]);
  useEffect(() => {
    const v = ref.current!;
    v.muted = true;
    const play = () => {
      if (!document.hidden && v.paused) void v.play().catch(() => {});
    };
    play();
    document.addEventListener("visibilitychange", play);
    return () => document.removeEventListener("visibilitychange", play);
  }, []);
  function toggle() {
    const v = ref.current!;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (v.paused)
      void v.play().catch(() => {
        v.muted = true;
        setMuted(true);
      });
  }
  return (
    <figure className="reel frame" aria-label="Showreel">
      <Glow
        video={ref}
        src={intro.video}
        strength={viewingProject ? 0 : glow}
      />
      <video
        ref={ref}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        tabIndex={-1}
        disablePictureInPicture
        disableRemotePlayback
        poster={intro.poster || undefined}
        src={intro.video}
        onError={() => setFailed(true)}
      />
      {failed ? (
        <span className="reel-error">Showreel unavailable</span>
      ) : (
        <button
          className="sound"
          aria-label={muted ? "Unmute showreel" : "Mute showreel"}
          onClick={toggle}
        >
          {muted ? <VolumeX size={21} /> : <Volume2 size={21} />}
        </button>
      )}
    </figure>
  );
}
function Project({
  p,
  open,
  previews,
}: {
  p: Entry;
  open: (p: Entry, source: HTMLElement) => void;
  previews: boolean;
}) {
  const [hovering, hover] = useState(false);
  const [previewing, play] = useState(false);
  useEffect(() => {
    if (!hovering || !previews || !p.video) return;
    // Let people move across the gallery without loading every video.
    const timer = window.setTimeout(() => play(true), 240);
    function stop() {
      hover(false);
    }
    window.addEventListener("blur", stop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("blur", stop);
      play(false);
    };
  }, [hovering, previews, p.video]);
  return (
    <button
      className="project frame"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && previews && canHover()) hover(true);
      }}
      onPointerLeave={() => hover(false)}
      onClick={(e) => {
        hover(false);
        open(p, e.currentTarget);
      }}
      aria-label={"Watch " + p.title}
    >
      {p.image ? (
        <img loading="lazy" src={p.image} alt="" />
      ) : (
        <video
          preload="metadata"
          muted
          playsInline
          className="video-cover"
          src={p.video + "#t=1.5"}
          onLoadedMetadata={({ currentTarget: video }) => {
            if (video.duration <= 1.5) video.currentTime = video.duration / 2;
          }}
          aria-hidden="true"
        />
      )}
      {previewing && previews && (
        <video
          className="project-preview"
          src={p.video}
          muted
          playsInline
          autoPlay
          loop
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          onPlaying={(e) => e.currentTarget.classList.add("playing")}
          onError={() => hover(false)}
        />
      )}
      <span className="project-info">
        <i className="round">
          <ArrowUpRight size={21} />
        </i>
        <span>{p.title}</span>
      </span>
    </button>
  );
}
const initialCount = 6;
function HomeGallery({
  projects,
  open,
  previews,
  labels,
}: {
  projects: Entry[];
  open: (p: Entry, source: HTMLElement) => void;
  previews: boolean;
  labels: Content["gallery"];
}) {
  const [expanded, setExpanded] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const older = projects.slice(initialCount);
  function toggle(button: HTMLButtonElement) {
    setExpanded(!expanded);
    requestAnimationFrame(() => {
      const target = expanded ? button : grid.current?.children[initialCount];
      if (!(target instanceof HTMLElement)) return;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <>
      <div ref={grid} className="covers home-gallery" id="home-gallery">
        {(expanded ? projects : projects.slice(0, initialCount)).map(
          (p, index) => (
            <Project key={index} p={p} open={open} previews={previews} />
          ),
        )}
      </div>
      {older.length > 0 && (
        <div className="gallery-more">
          {!expanded && (
            <div className="gallery-hint" aria-hidden="true">
              {older.slice(0, 3).map((p, index) => (
                <div key={index}>
                  {p.image && <img loading="lazy" src={p.image} alt="" />}
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            className="pill gallery-toggle"
            aria-expanded={expanded}
            aria-controls="home-gallery"
            onClick={(e) => toggle(e.currentTarget)}
          >
            {expanded
              ? labels.less.trim() || "Show less"
              : labels.more.trim() || "Show more"}
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );
}
function Viewer({
  p,
  close: done,
  projects,
  select,
  source,
  speed,
  glow,
  analytics,
}: {
  source: HTMLElement | null;
  speed: number;
  glow: number;
  analytics: boolean;
  p: Entry;
  close: () => void;
  projects: Entry[];
  select: (project: Entry) => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const closing = useRef(false);
  usePlayback(player, p.video, analytics);
  const position = projects.indexOf(p);
  const step = (direction: number) =>
    select(
      projects[(position + direction + projects.length) % projects.length],
    );
  function fly(el: HTMLDialogElement, reverse: boolean) {
    if (!speed || !source || !source.isConnected) return;
    const from = source.getBoundingClientRect(),
      to = el.getBoundingClientRect();
    if (!from.width || !to.width) return;
    const x = from.left + from.width / 2 - to.left - to.width / 2,
      y = from.top + from.height / 2 - to.top - to.height / 2;
    return el.animate(
      [
        {
          transform:
            "translate(" +
            x +
            "px," +
            y +
            "px) scale(" +
            from.width / to.width +
            "," +
            from.height / to.height +
            ")",
          opacity: 0.4,
        },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: reverse ? speed * 0.65 : speed,
        direction: reverse ? "reverse" : "normal",
        easing: reverse
          ? "cubic-bezier(.6,0,.8,.3)"
          : "cubic-bezier(.16,.82,.22,1)",
      },
    );
  }
  function close() {
    if (closing.current) return;
    closing.current = true;
    player.current?.pause();
    const el = box.current!;
    const finish = () => {
      el.close();
      done();
      source?.focus({ preventScroll: true });
    };
    const animation = fly(el, true);
    if (animation) void animation.finished.then(finish, finish);
    else finish();
  }
  useLayoutEffect(() => {
    const el = box.current!;
    el.showModal();
    const opening = fly(el, false);
    return () => {
      opening?.cancel();
      el.close();
    };
  }, []);
  return (
    <dialog
      ref={box}
      aria-label={p.title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={(event) => {
        if (
          event.target instanceof HTMLVideoElement ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey
        )
          return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onClick={(e) => {
        if (e.target === box.current) close();
      }}
      className="viewer"
    >
      <Glow video={player} src={p.video} strength={glow} />
      <article>
        <div>
          <h3 aria-live="polite">{p.title}</h3>
          <button aria-label="Close project" onClick={close} className="round">
            <X />
          </button>
        </div>
        {p.video ? (
          <video
            key={p.video}
            ref={player}
            src={p.video}
            controls
            playsInline
            autoPlay
            poster={p.image || undefined}
          />
        ) : (
          p.image && <img src={p.image} alt={p.title} />
        )}
        {projects.length > 1 && (
          <div className="viewer-nav">
            <button type="button" onClick={() => step(-1)}>
              <ArrowLeft size={17} /> Previous
            </button>
            <span>
              {position + 1} / {projects.length}
            </span>
            <button type="button" onClick={() => step(1)}>
              Next <ArrowRight size={17} />
            </button>
          </div>
        )}
        <p>{[p.meta, p.description].filter(Boolean).join(" · ")}</p>
        {p.link && <a href={p.link}>Visit project ↗</a>}
      </article>
    </dialog>
  );
}
export default function Portfolio({
  data: d,
  preview,
  view,
}: {
  data: Content;
  preview: boolean;
  view: string;
}) {
  const {
    intro: i,
    appearance: a,
    navigation: n,
    profile: f,
    sections: s,
    contact: c,
  } = d;
  const [selected, select] = useState<Entry | null>(null);
  const source = useRef<HTMLElement | null>(null);
  function open(p: Entry, button: HTMLElement) {
    source.current = button;
    select(p);
  }
  const root = useRef<HTMLElement>(null);
  const [menu, setMenu] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const animate = a.animation && !reduced;
  const studio = d.studio;
  const analytics = studio.analytics && !preview;
  useVisits(analytics);
  const glow = animate ? a.glow : 0;
  const showForm = studio.inquiry;
  const status =
    studio.availability === "Hidden"
      ? ""
      : f.status.trim() ||
        (studio.availability === "Booked"
          ? "Currently booked"
          : "Available for projects");
  const previews = animate && a.hoverPreviews && !selected;
  const href = (link: string) =>
    preview && /^\/(?:$|#|projects|contact)/.test(link)
      ? "/preview" + (link === "/" ? "" : link)
      : link;
  const projects = live(s.projects.items);
  const enabled = (k: Key) =>
    !s[k].hidden &&
    (!["projects", "recent"].includes(k) || projects.length > 0) &&
    (["profile", "contact", "recent"].includes(k) ||
      live(s[k].items).length > 0);
  const links = live(n.links)
    .filter((l) => l.link !== "/projects" || projects.length > 0)
    .filter(
      (l) =>
        !l.link.startsWith("/#") ||
        !Object.hasOwn(s, l.link.slice(2)) ||
        enabled(l.link.slice(2) as Key),
    );
  const brandIcon = n.logo ? (
    <span className="brand-avatar">
      <img src={n.logo} alt="" />
    </span>
  ) : (
    <i />
  );
  const logo = (
    <a href={href("/")} className="brand">
      {brandIcon}
      {n.brand}
    </a>
  );
  const nav = links.map((l, j) => (
    <a key={j} href={href(l.link)} onClick={() => setMenu(false)}>
      {l.title}
    </a>
  ));
  const cta = (
    <a
      className="nav-cta"
      onClick={() => setMenu(false)}
      href={href(showForm && studio.useFormLink ? "/contact#inquiry" : n.link)}
    >
      <Sparkles size={19} strokeWidth={1.5} />
      {n.cta}
    </a>
  );
  const actions = (both = true) => (
    <div className="actions">
      {both &&
        i.primary &&
        (i.primaryLink !== "/projects" || projects.length > 0) && (
          <a className="pill" href={href(i.primaryLink)}>
            {i.primary}
          </a>
        )}
      {i.secondary && (
        <a className="pill white" href={href(i.secondaryLink)}>
          {i.secondary}
        </a>
      )}
    </div>
  );
  const covers = (count: number) => (
    <div className="covers">
      {projects.slice(0, count).map((p, j) => (
        <Project p={p} key={j} open={open} previews={previews} />
      ))}
    </div>
  );
  const contactInfo = (
    <div className="actions">
      <a className="pill" href={c.social}>
        <AtSign size={17} />
        {c.socialButton}
      </a>
      <a className="pill white" href={"mailto:" + c.email}>
        <Mail size={17} />
        {c.emailButton}
      </a>
    </div>
  );
  function section(k: Key): ReactNode {
    const group = s[k],
      items = live(group.items);
    const heading = <Heading s={group} />;
    switch (k) {
      case "profile":
        return (
          <>
            {heading}
            <div className="bio split">
              <div className="panel profile-card">
                <div className="portrait">
                  {f.portrait ? (
                    <img src={f.portrait} alt={f.name} />
                  ) : (
                    <div
                      className="monogram"
                      style={{
                        backgroundImage: a.background
                          ? 'url("' + a.background + '")'
                          : undefined,
                      }}
                    >
                      {brandIcon}
                    </div>
                  )}
                  {status && (
                    <small className={studio.availability}>{status}</small>
                  )}
                </div>
                <h3>{f.name}</h3>
                <p>{f.role}</p>
                <div className="social">
                  <a href={c.social} aria-label={c.socialButton}>
                    <AtSign />
                  </a>
                  <a href={"mailto:" + c.email} aria-label={c.emailButton}>
                    <Mail />
                  </a>
                </div>
                <a className="pill" href={href(i.secondaryLink)}>
                  {f.button}
                </a>
              </div>
              <div className="panel resume">
                <p>{f.bio}</p>
                <div className="tags">
                  {f.skills
                    .split(",")
                    .filter(Boolean)
                    .map((tag, j) => (
                      <span key={j}>{tag.trim()}</span>
                    ))}
                </div>
                {items.map((v, j) => (
                  <div className="client" key={j}>
                    {v.image && <img src={v.image} alt="" />}
                    {v.title}
                    <small>{v.meta}</small>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
      case "process":
        return (
          <>
            {heading}
            <div className="steps">
              {items.map((p, j) => {
                const Icon = [Send, Layers, Clapperboard, PackageCheck][j % 4];
                return (
                  <article className="panel" key={j}>
                    <small>{j + 1}</small>
                    <Icon strokeWidth={1.4} />
                    <h3>{p.title}</h3>
                    <p>{p.description}</p>
                    <span>Step {j + 1}</span>
                  </article>
                );
              })}
            </div>
            {actions()}
          </>
        );
      case "services":
        return (
          <>
            <div className="row">
              {heading}
              {actions(false)}
            </div>
            <div className="services-grid">
              {[0, 1].map((col) => (
                <div key={col}>
                  {items.map((p, j) => {
                    const Icon = [Monitor, Boxes, Type, PanelsTopLeft][j % 4];
                    return (
                      Math.floor(j / Math.ceil(items.length / 2)) === col && (
                        <article className="panel" key={j}>
                          <h3>
                            <Icon size={21} />
                            {p.title}
                          </h3>
                          <p>{p.description}</p>
                          {p.image && (
                            <img loading="lazy" src={p.image} alt="" />
                          )}
                        </article>
                      )
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="ticker">
              <div>
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} aria-hidden={idx > 0}>
                    {f.skills.split(",").map((t, j) => (
                      <span key={j}>
                        <Sparkles size={16} />
                        {t.trim()}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </>
        );
      case "recent":
        return (
          <>
            <div className="row">
              {heading}
              {actions()}
            </div>
            {covers(2)}
          </>
        );
      case "benefits":
        return (
          <>
            {heading}
            <div className="benefit-grid">
              {items.map((v, j) => (
                <article key={j} className="panel">
                  <h3>
                    <Check />
                    {v.title}
                  </h3>
                  <p>{v.description}</p>
                </article>
              ))}
            </div>
          </>
        );
      case "testimonials":
        return (
          <div className="split">
            <div>
              {heading}
              {actions()}
            </div>
            <div>
              {items.map((v, j) => (
                <blockquote className="panel" key={j}>
                  {v.image && <img src={v.image} alt="" />}
                  <h3>{v.title}</h3>
                  <small>{v.meta}</small>
                  <p>{v.description}</p>
                </blockquote>
              ))}
            </div>
          </div>
        );
      case "faq":
        return (
          <div className="split">
            <div>
              {heading}
              {actions()}
            </div>
            <div>
              {items.map((v, j) => (
                <details name="faq" key={j}>
                  <summary>
                    {v.title}
                    <Plus size={18} />
                  </summary>
                  <p>{v.description}</p>
                </details>
              ))}
            </div>
          </div>
        );
      case "contact":
        return (
          <div className="split">
            <div>
              {heading}
              {items.map((v, j) => (
                <article key={j}>
                  <h3>{v.title}</h3>
                  <p>{v.description}</p>
                </article>
              ))}
              {contactInfo}
            </div>
            {showForm ? (
              <Inquiry data={d} preview={preview} />
            ) : c.banner ? (
              <div className="frame">
                <img src={c.banner} alt="" />
              </div>
            ) : (
              projects[1] && (
                <Project p={projects[1]} open={open} previews={previews} />
              )
            )}
          </div>
        );
    }
  }
  const style = {
    "--base": a.base,
    "--secondary": a.accent,
    "--white": a.heading,
    "--copy": a.body,
    "--font": a.font === "Satoshi" ? "Satoshi" : a.font + " Variable",
    "--blur": a.blur + "px",
  } as CSSProperties;
  const home = view === "home";
  return (
    <main
      ref={root}
      style={style}
      className={[
        "portfolio",
        animate ? "animated" : "",
        animate && a.interactiveGlass ? "interactive-glass" : "",
        a.mono ? "mono" : "",
        home ? "home" : "subpage",
      ].join(" ")}
    >
      {animate && !selected && (a.cursor || a.interactiveGlass) && (
        <MouseEffects
          root={root}
          cursor={a.cursor}
          glass={a.interactiveGlass}
        />
      )}
      {preview && (
        <a href="/admin" className="preview-label">
          Draft · Back to editor
        </a>
      )}
      <header className={menu ? "expanded" : ""}>
        {logo}
        <nav>
          <GlassLinks
            items={links.map((l) => ({ ...l, link: href(l.link) }))}
            close={() => setMenu(false)}
            speed={animate && a.liquidNav ? a.speed : 0}
          />
          {cta}
        </nav>
        <button
          aria-label="Toggle navigation"
          aria-expanded={menu}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </header>
      {a.background && (
        <div className="sky">
          <img src={a.background} alt="" fetchPriority="high" />
        </div>
      )}
      {home && (
        <>
          <div className={"intro " + i.alignment}>
            <div>
              <div className="intro-badges">
                {i.role && <span className="badge">{i.role}</span>}
                {status && (
                  <a
                    className={"availability " + studio.availability}
                    href={href(showForm ? "/contact#inquiry" : "/contact")}
                  >
                    {status}
                  </a>
                )}
              </div>
              <h1>
                {i.headline}
                <span>{i.emphasis}</span>
                {enabled("profile") && (
                  <a
                    className="round"
                    href="#profile"
                    aria-label="View profile"
                  >
                    <ArrowUpRight />
                  </a>
                )}
              </h1>
              <p>{i.description}</p>
              {actions()}
            </div>
            <div className="notes">
              {[
                [i.note1, i.credit1],
                [i.note2, i.credit2],
              ].map(
                ([note, credit], j) =>
                  note && (
                    <aside key={j}>
                      <p>{note}</p>
                      <span className="credit">{credit}</span>
                      <NoteCursor
                        follow={animate && a.cursor && !selected}
                        second={j === 1}
                      />
                    </aside>
                  ),
              )}
            </div>
          </div>
          {i.video && (
            <Showreel intro={i} viewingProject={!!selected} glow={glow} />
          )}
        </>
      )}
      {d.order
        .filter((k) => (home ? enabled(k) : k === view))
        .map((k) => (
          <section id={k} key={k} className={"block " + k}>
            <motion.div
              className="inner"
              initial={false}
              onViewportEnter={(entry) => entry?.target.classList.add("seen")}
              viewport={{ once: true }}
            >
              {k === "projects" && home ? (
                <HomeGallery
                  projects={projects}
                  open={open}
                  previews={previews}
                  labels={d.gallery}
                />
              ) : k === "projects" ? (
                <>
                  <Heading s={s.projects} />
                  {covers(projects.length)}
                </>
              ) : (
                section(k)
              )}
            </motion.div>
          </section>
        ))}
      <footer>
        <div className="row">
          {logo}
          <div className="social">
            <a href={c.social}>{c.socialButton} ↗</a>
            <a href={"mailto:" + c.email}>{c.email}</a>
          </div>
        </div>
        <nav>{nav}</nav>
        <p>
          © {new Date().getFullYear()} {c.copyright}
        </p>
      </footer>
      {selected && (
        <Viewer
          source={source.current}
          speed={animate && a.expansion ? a.speed : 0}
          glow={glow}
          analytics={analytics}
          p={selected}
          projects={projects}
          select={select}
          close={() => select(null)}
        />
      )}
    </main>
  );
}
