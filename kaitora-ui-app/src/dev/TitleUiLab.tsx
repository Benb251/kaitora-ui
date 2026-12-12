import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { sfx } from "../audio/sfx";
import "./titleUiLab.css";

type Treatment = "a" | "b" | "c";
type SpriteState = "normal" | "hover" | "pressed";
const treatments: { id: Treatment; name: string }[] = [
  { id: "a", name: "Imperial Forged" },
  { id: "b", name: "Spirit Jade" },
  { id: "c", name: "Cinematic 3D" },
];
const labels = ["TIẾP TỤC", "GAME MỚI", "TÙY CHỌN", "CÀI ĐẶT", "THOÁT"];
const sprite = (active: boolean, state: SpriteState) =>
  `/assets/frames_buttons/btn_menu_${active ? "active" : "teal"}_${state}.png`;
const vars = (values: Record<string, string | number>) =>
  values as CSSProperties;
const clamp = (n: number) => Math.max(-1, Math.min(1, n));
const particles = (count: number) =>
  Array.from({ length: count }, (_, i) => (
    <i
      key={i}
      style={vars({
        "--i": i,
        "--x": `${(i * 37 + 11) % 100}%`,
        "--y": `${(i * 23 + 19) % 100}%`,
        "--dx": `${(i % 2 ? 1 : -1) * (12 + i * 3)}px`,
        "--delay": `${-i * 0.47}s`,
        "--duration": `${3.6 + (i % 5) * 0.7}s`,
      })}
    />
  ));

// Fixed, independently scattered origins keep the embers steady across UI updates.
const embers = [
  [21.4, 64.2, 2.3, -18, 48, 4.3, -1.7],
  [73.8, 55.6, 3.8, 24, 74, 5.1, -3.9],
  [46.1, 76.4, 2.7, -11, 59, 3.8, -0.6],
  [61.7, 68.3, 4.2, 17, 86, 5.7, -4.6],
  [32.9, 53.1, 3.1, -26, 63, 4.8, -2.4],
  [80.3, 72.8, 2.1, 9, 44, 3.6, -2.9],
  [53.6, 59.4, 4.5, -15, 92, 6.2, -5.1],
  [26.5, 77.2, 3.5, 21, 70, 5.3, -0.9],
  [67.2, 52.7, 2.5, -8, 54, 4.1, -3.2],
  [40.8, 66.9, 3.9, 29, 81, 5.9, -4.2],
  [18.7, 57.8, 2, -22, 46, 3.9, -1.2],
  [76.1, 62.5, 3.3, 13, 68, 4.7, -3.6],
  [57.9, 74.1, 2.8, -31, 77, 5.5, -2.1],
  [36.2, 60.7, 4.1, 6, 88, 6.1, -5.4],
].map(([x, y, size, dx, rise, duration, delay], i) => (
  <i
    key={i}
    style={vars({
      "--x": `${x}%`,
      "--y": `${y}%`,
      "--size": `${size}px`,
      "--dx": `${dx}px`,
      "--rise": `${rise}px`,
      "--duration": `${duration}s`,
      "--delay": `${delay}s`,
    })}
  />
));

export default function TitleUiLab() {
  const [logo, setLogo] = useState<Treatment>("a");
  const [buttons, setButtons] = useState<Treatment>("c");
  const [baseline, setBaseline] = useState(false);
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [pressed, setPressed] = useState<number | null>(null);
  const [intro, setIntro] = useState({ logo: 0, buttons: 0 });
  const [hits, setHits] = useState<number[]>(() => labels.map(() => 0));
  const [impact, setImpact] = useState<{
    index: number;
    serial: number;
  } | null>(null);
  const [toast, setToast] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const slots = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedRef = useRef(0);
  const reducedMotion = useRef(false);
  const mounted = useRef(false);
  const serial = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const motion = useRef({
    x: 0,
    y: 0,
    mx: 0,
    my: 0,
    slot: -1,
    previousSlot: -1,
    writtenX: 0,
    writtenY: 0,
    writtenMX: 0,
    writtenMY: 0,
    raf: 0,
  });
  const choose = useCallback((index: number, sound = true) => {
    if (selectedRef.current !== index && sound) sfx.hover();
    selectedRef.current = index;
    setSelected(index);
  }, []);
  const clearInteraction = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
    setImpact(null);
    setToast("");
    setPressed(null);
    setHovered(null);
  }, []);

  const activate = useCallback(
    (index: number) => {
      choose(index, false);
      setHovered(null);
      setPressed(null);
      sfx.click();
      const nextSerial = ++serial.current;
      setHits((current) =>
        current.map((hit, i) => (i === index ? hit + 1 : hit)),
      );
      setImpact({ index, serial: nextSerial });
      setToast(`${labels[index]} · Đã thử tương tác`);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (!mounted.current) return;
        setToast("");
        setImpact(null);
        timer.current = undefined;
      }, 2600);
    },
    [choose],
  );

  const replay = useCallback(() => {
    clearInteraction();
    setIntro((current) => ({
      logo: current.logo + 1,
      buttons: current.buttons + 1,
    }));
    sfx.tab();
  }, [clearInteraction]);

  const preset = useCallback(
    (id: Treatment) => {
      setLogo(id);
      setButtons(id);
      setBaseline(false);
      replay();
    },
    [replay],
  );

  const mix = (part: "logo" | "buttons", id: Treatment) => {
    clearInteraction();
    if (part === "logo") setLogo(id);
    else setButtons(id);
    setIntro((current) => ({ ...current, [part]: current[part] + 1 }));
    sfx.tab();
  };

  const toggleBaseline = useCallback(() => {
    setBaseline((value) => !value);
    replay();
  }, [replay]);

  const flushMotion = useCallback(() => {
    const m = motion.current;
    m.raf = 0;
    if (m.x !== m.writtenX || m.y !== m.writtenY) {
      stage.current?.style.setProperty("--px", String(m.x));
      stage.current?.style.setProperty("--py", String(m.y));
      m.writtenX = m.x;
      m.writtenY = m.y;
    }
    if (m.previousSlot !== m.slot && m.previousSlot >= 0) {
      const previous = slots.current[m.previousSlot];
      previous?.style.setProperty("--mx", "0px");
      previous?.style.setProperty("--my", "0px");
    }
    if (
      m.slot >= 0 &&
      (m.slot !== m.previousSlot ||
        m.mx !== m.writtenMX ||
        m.my !== m.writtenMY)
    ) {
      const target = slots.current[m.slot];
      target?.style.setProperty("--mx", `${m.mx}px`);
      target?.style.setProperty("--my", `${m.my}px`);
    }
    m.previousSlot = m.slot;
    m.writtenMX = m.mx;
    m.writtenMY = m.my;
  }, []);

  const scheduleMotion = useCallback(() => {
    if (!motion.current.raf)
      motion.current.raf = requestAnimationFrame(flushMotion);
  }, [flushMotion]);

  const resetMotion = useCallback(() => {
    const m = motion.current;
    cancelAnimationFrame(m.raf);
    Object.assign(m, { x: 0, y: 0, mx: 0, my: 0, slot: -1 });
    flushMotion();
  }, [flushMotion]);

  const resetSlotMotion = useCallback(
    (index: number) => {
      const m = motion.current;
      if (m.slot !== index) return;
      Object.assign(m, { slot: -1, mx: 0, my: 0 });
      scheduleMotion();
    },
    [scheduleMotion],
  );

  const pointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      event.pointerType === "touch" ||
      baseline ||
      (logo !== "c" && buttons !== "c") ||
      reducedMotion.current
    )
      return;
    const rect = event.currentTarget.getBoundingClientRect();
    const m = motion.current;
    m.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1);
    m.y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1);
    const slot = (event.target as HTMLElement).closest<HTMLButtonElement>(
      ".tul-slot",
    );
    m.slot = slot && buttons === "c" ? slots.current.indexOf(slot) : -1;
    if (slot && buttons === "c") {
      const box = slot.getBoundingClientRect();
      m.mx = clamp(((event.clientX - box.left) / box.width) * 2 - 1) * 4;
      m.my = clamp(((event.clientY - box.top) / box.height) * 2 - 1) * 4;
    } else {
      m.mx = 0;
      m.my = 0;
    }
    scheduleMotion();
  };
  useLayoutEffect(() => {
    mounted.current = true;
    const resize = () => {
      const box = root.current?.getBoundingClientRect();
      stage.current?.style.setProperty(
        "--stage-scale",
        String(
          Math.min(
            (box?.width || innerWidth) / 1920,
            (box?.height || innerHeight) / 1080,
          ),
        ),
      );
    };
    resize();
    const observer = new ResizeObserver(resize);
    if (root.current) observer.observe(root.current);
    const images: HTMLImageElement[] = [];
    for (const active of [true, false])
      for (const state of ["normal", "hover", "pressed"] as const) {
        const img = new Image();
        img.src = sprite(active, state);
        images.push(img);
      }
    return () => {
      mounted.current = false;
      observer.disconnect();
      cancelAnimationFrame(motion.current.raf);
      motion.current.raf = 0;
      clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      reducedMotion.current = query.matches;
      if (query.matches) resetMotion();
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [resetMotion]);
  useEffect(() => {
    const release = () => setPressed(null);
    const blur = () => {
      release();
      setHovered(null);
      resetMotion();
    };
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.isComposing ||
        target.closest(
          'textarea,[contenteditable="true"],input:not([type=checkbox])',
        )
      )
        return;
      resetMotion();
      setHovered(null);
      const key = event.key.toLowerCase();
      if (!event.repeat && ["1", "2", "3"].includes(key)) {
        event.preventDefault();
        preset(treatments[Number(key) - 1].id);
        return;
      }
      if (!event.repeat && key === "r") {
        event.preventDefault();
        replay();
        return;
      }
      if (!event.repeat && key === "0") {
        event.preventDefault();
        toggleBaseline();
        return;
      }
      // Panel buttons, selects and checkboxes retain their native keyboard behavior.
      if (target.closest(".tul-panel")) return;
      const arrow = [
        "ArrowDown",
        "ArrowRight",
        "ArrowUp",
        "ArrowLeft",
      ].includes(event.key);
      if (arrow) {
        event.preventDefault();
        const direction =
          event.key === "ArrowDown" || event.key === "ArrowRight" ? 1 : -1;
        const index =
          (selectedRef.current + direction + labels.length) % labels.length;
        choose(index);
        slots.current[index]?.focus({ preventScroll: true });
      } else if (event.key === "Enter" && !target.closest("button")) {
        event.preventDefault();
        if (!event.repeat) activate(selectedRef.current);
      }
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", release);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", blur);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", release);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", blur);
      window.removeEventListener("blur", blur);
    };
  }, [activate, choose, preset, replay, resetMotion, toggleBaseline]);

  return (
    <div className="tul-root" ref={root}>
      <div
        className="tul-stage"
        ref={stage}
        data-logo={logo}
        data-buttons={buttons}
        data-baseline={baseline}
        onPointerMove={pointerMove}
        onPointerLeave={() => {
          resetMotion();
          setHovered(null);
          setPressed(null);
        }}
      >
        <div className="tul-logo" aria-label="KAITORA">
          <div className="tul-logo-depth">
            <div className="tul-logo-intro" key={intro.logo}>
              <div className="tul-logo-idle">
                <img
                  className="tul-logo-image"
                  src="/assets/branding/kaitora_logo.png"
                  alt="KAITORA"
                  draggable={false}
                />
                <span className="tul-logo-warm" aria-hidden="true" />
                <span className="tul-logo-jade" aria-hidden="true" />
                <span className="tul-logo-sheen" aria-hidden="true" />
                <span className="tul-logo-flame" aria-hidden="true" />
                <span className="tul-embers" aria-hidden="true">
                  {embers}
                </span>
              </div>
            </div>
          </div>
        </div>
        <nav
          className="tul-menu"
          aria-label="Menu thử nghiệm"
          style={vars({ "--selected": selected })}
        >
          <span className="tul-cursor" aria-hidden="true">
            <i />
            <i />
          </span>
          {labels.map((label, index) => {
            const state: SpriteState =
              pressed === index
                ? "pressed"
                : hovered === index
                  ? "hover"
                  : "normal";
            return (
              <button
                className="tul-slot"
                type="button"
                key={label}
                ref={(node) => {
                  slots.current[index] = node;
                }}
                aria-current={selected === index ? true : undefined}
                tabIndex={selected === index ? 0 : -1}
                data-active={selected === index}
                style={vars({ "--i": index, width: 298, height: 74 })}
                onPointerEnter={() => {
                  setHovered(index);
                  choose(index);
                }}
                onPointerLeave={() => {
                  resetSlotMotion(index);
                  setHovered(null);
                  setPressed(null);
                }}
                onPointerDown={(event) => {
                  if (event.button === 0) setPressed(index);
                }}
                onPointerCancel={() => setPressed(null)}
                onFocus={() => {
                  choose(index);
                }}
                onKeyDown={(event) => {
                  if (event.key === " " || event.key === "Enter") {
                    if (event.repeat) event.preventDefault();
                    else setPressed(index);
                  }
                }}
                onBlur={() => setPressed(null)}
                onClick={() => activate(index)}
              >
                <span className="tul-entry" key={intro.buttons}>
                  <span className="tul-magnet">
                    <span className="tul-face">
                      <span
                        className="tul-recoil"
                        data-hit={impact?.index === index}
                        data-pulse={hits[index] % 2 ? "odd" : "even"}
                      >
                        <img
                          className="tul-sprite tul-teal"
                          src={sprite(false, state)}
                          alt=""
                          draggable={false}
                        />
                        <img
                          className="tul-sprite tul-active"
                          src={sprite(true, state)}
                          alt=""
                          draggable={false}
                        />
                        <span className="tul-silk" />
                        <span className="tul-edges" />
                        <span className="tul-glint" />
                        <span className="tul-label">{label}</span>
                        {impact?.index === index && (
                          <span
                            className="tul-impact"
                            key={impact.serial}
                            aria-hidden="true"
                          >
                            {Array.from({ length: 10 }, (_, i) => (
                              <i key={i} style={vars({ "--i": i })} />
                            ))}
                          </span>
                        )}
                      </span>
                    </span>
                  </span>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="tul-dust" aria-hidden="true">
          {particles(15)}
        </div>
        <aside className="tul-panel" aria-label="Bảng thử nghiệm giao diện">
          <header className="tul-header">
            <div>
              <small className="tul-eyebrow">KAITORA / TITLE SCREEN</small>
              <h1>UI Animation Lab</h1>
            </div>
            <span className="tul-live">
              {baseline
                ? "Baseline"
                : logo === buttons
                  ? `Preset ${logo.toUpperCase()}`
                  : "Mix"}
            </span>
          </header>
          <div className="tul-controls">
            <div
              className="tul-preset-grid"
              role="group"
              aria-label="Bộ phong cách"
            >
              {treatments.map((item, index) => (
                <button
                  type="button"
                  className="tul-preset"
                  key={item.id}
                  data-picked={
                    !baseline && logo === item.id && buttons === item.id
                  }
                  aria-pressed={
                    !baseline && logo === item.id && buttons === item.id
                  }
                  onClick={() => preset(item.id)}
                >
                  <kbd>{index + 1}</kbd>
                  <span>
                    {item.id.toUpperCase()} · {item.name}
                  </span>
                </button>
              ))}
            </div>
            <div className="tul-mix">
              <label>
                <span>Logo</span>
                <select
                  value={logo}
                  onChange={(event) =>
                    mix("logo", event.target.value as Treatment)
                  }
                >
                  {treatments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id.toUpperCase()} · {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Nút menu</span>
                <select
                  value={buttons}
                  onChange={(event) =>
                    mix("buttons", event.target.value as Treatment)
                  }
                >
                  {treatments.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.id.toUpperCase()} · {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="tul-baseline">
              <input
                type="checkbox"
                checked={baseline}
                onChange={toggleBaseline}
              />
              <span>Show Old Baseline</span>
              <kbd>0</kbd>
            </label>
            <div className="tul-actions">
              <button type="button" onClick={replay}>
                Replay Intro <kbd>R</kbd>
              </button>
              <button
                type="button"
                onClick={() => activate(selectedRef.current)}
              >
                Test Click Impact
              </button>
            </div>
          </div>
          <footer className="tul-help">
            ↑ ↓ Chọn · Enter Thử · Tab Đổi điều khiển
          </footer>
        </aside>
        {toast && (
          <div className="tul-toast" role="status">
            <small>PHẢN HỒI TƯƠNG TÁC</small>
            <strong>{toast}</strong>
          </div>
        )}
      </div>
    </div>
  );
}
