((cssText, artDataUrl, titleArtDataUrl, posterArtDataUrl, taskMapArtDataUrl, themeConfig) => {
  const STATE_KEY = "__CODEX_DREAM_SKIN_STATE__";
  const DISABLED_KEY = "__CODEX_DREAM_SKIN_DISABLED__";
  const STYLE_ID = "codex-dream-skin-style";
  const CHROME_ID = "codex-dream-skin-chrome";
  const TITLE_ART_ID = "codex-dream-skin-home-title-art";
  const EVA_HOME_SUBTITLE_ID = "codex-dream-skin-eva-home-subtitle";
  const POSTER_ART_ID = "codex-dream-skin-poster-art";
  const TASK_MAP_ART_ID = "codex-dream-skin-home-task-map-art";
  const TASK_MAP_SHELL_ID = "codex-dream-skin-home-task-map";
  const EVA_DOGMA_LABEL_ID = "codex-dream-skin-eva-dogma-label";
  const SUGGESTION_ART_CLASS = "dream-skin-suggestion-art";
  const SUGGESTION_LIST_ITEM_CLASS = "group/home-suggestion-list-item";
  const ARKNIGHTS_REPAIR_FALLBACK_CLASS = "dream-skin-arknights-repair-fallback";
  const THEME_OWNER_ATTR = "data-dream-skin-theme-owner";
  const CONVERSATION_CLASSES = [
    "dream-skin-thread-content", "dream-skin-message",
    "dream-skin-message-user", "dream-skin-message-user-bubble",
    "dream-skin-message-assistant", "dream-skin-message-meta",
    "dream-skin-message-consensus",
    "dream-skin-native-message-time", "dream-skin-composer-surface",
    "composer-surface-chrome", "dream-skin-diff-card",
    "dream-skin-audio-player", "dream-skin-audio-icon",
    "dream-skin-audio-controls", "dream-skin-audio-progress",
    "dream-skin-resource-card", "dream-skin-resource-card-icon",
    "dream-skin-composer-add-menu", "dream-skin-composer-add-menu-surface",
  ];
  const SIDEBAR_CLASSES = ["dream-skin-sidebar-expand", "dream-skin-eva-sidebar-brand"];
  const COMPOSER_META_CLASS = "dream-skin-composer-meta";
  const TASK_MAP_LABELS = [
    ["探索并理解代码", "情报解析"],
    ["构建新功能、应用或工具", "系统构筑"],
    ["审查代码并提出修改建议", "合议审查"],
    ["修复问题和失败", "系统复旧"],
  ];
  const SHELL_ATTR = "data-dream-shell";
  const THEME_ATTR = "data-dream-theme";
  const ART_ATTRS = [
    "data-dream-art-wide", "data-dream-art-safe", "data-dream-task-mode",
    "data-dream-art-safe-area", "data-dream-art-task-mode", "data-dream-art-aspect",
    "data-dream-art-ready",
  ];
  const VERSION = __DREAM_SKIN_VERSION_JSON__;
  const STYLE_REVISION = __DREAM_SKIN_STYLE_REVISION_JSON__;
  const PAYLOAD_REVISION = __DREAM_SKIN_PAYLOAD_REVISION_JSON__;
  const THEME = themeConfig && typeof themeConfig === "object" ? themeConfig : {};
  const ACTIVE_THEME_ID = THEME.id || "custom";
  const ART = THEME.art && typeof THEME.art === "object" ? THEME.art : {};
  const ART_METADATA = THEME.artMetadata && typeof THEME.artMetadata === "object"
    ? THEME.artMetadata : null;
  const ANALYSIS_CACHE_KEY = "__CODEX_DREAM_SKIN_ANALYSIS_CACHE__";
  const THEME_VARIABLES = [
    "--ds-bg", "--ds-panel", "--ds-panel-2", "--ds-green", "--ds-lime",
    "--ds-cyan", "--ds-purple", "--ds-text", "--ds-muted", "--ds-line",
    "--ds-bg-rgb", "--ds-panel-rgb", "--ds-panel-2-rgb", "--ds-accent-rgb",
    "--ds-accent-alt-rgb", "--ds-secondary-rgb", "--ds-highlight-rgb",
    "--ds-text-rgb", "--ds-muted-rgb", "--ds-line-rgb",
    "--dream-art-focus-x", "--dream-art-focus-y", "--dream-art-position",
    "--dream-skin-focus-x", "--dream-skin-focus-y", "--dream-skin-art-position",
    "--dream-skin-name", "--dream-skin-tagline", "--dream-skin-project-prefix",
    "--dream-skin-project-label",
  ];
  const installToken = {};
  const existingAnalysisCache = window[ANALYSIS_CACHE_KEY];
  const analysisCache = existingAnalysisCache && typeof existingAnalysisCache.get === "function" &&
    typeof existingAnalysisCache.set === "function" ? existingAnalysisCache : new Map();
  window[ANALYSIS_CACHE_KEY] = analysisCache;
  let artAnalysis = typeof THEME.artKey === "string" ? analysisCache.get(THEME.artKey) ?? null : null;
  let analysisTimer = null;
  let samplingNativeShell = false;
  let rootObserver = null;
  const now = () => typeof performance === "object" && typeof performance.now === "function"
    ? performance.now() : Date.now();
  const metrics = {
    ensureCalls: 0,
    rootPasses: 0,
    routePasses: 0,
    layoutReads: 0,
    attributeWrites: 0,
    styleWrites: 0,
    textWrites: 0,
    analysisRuns: 0,
    analysisCacheHits: artAnalysis ? 1 : 0,
    firstEnsureMs: null,
    analysisMs: null,
  };
  const previous = window[STATE_KEY];
  const themeChanged = Boolean(previous?.themeId && previous.themeId !== ACTIVE_THEME_ID);
  let previousFullyCleaned = false;
  if (themeChanged && typeof previous.cleanup === "function") {
    /* A theme switch is an ownership boundary, not an incremental repaint.
       Tear the old theme down before creating any new object URLs or DOM so
       NERV and Arknights can never coexist for even one reconciliation pass. */
    previousFullyCleaned = previous.cleanup() === true;
    if (!previousFullyCleaned) {
      throw new Error(`Could not unload previous theme: ${previous.themeId}`);
    }
  }
  window[DISABLED_KEY] = false;
  for (const node of document.querySelectorAll(`[${THEME_OWNER_ATTR}]`)) {
    if (node.getAttribute(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) node.remove();
  }
  const ownThemeNode = (node) => {
    node?.setAttribute?.(THEME_OWNER_ATTR, ACTIVE_THEME_ID);
    return node;
  };
  const ownedElementById = (id) => {
    const node = document.getElementById(id);
    if (node && node.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
      node.remove();
      return null;
    }
    return node;
  };
  const objectUrlFor = (dataUrl) => {
    if (!dataUrl) return null;
    const comma = dataUrl.indexOf(",");
    const mime = /^data:([^;,]+)/.exec(dataUrl)?.[1] || "image/png";
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
  };
  const artUrl = objectUrlFor(artDataUrl);
  const titleArtUrl = objectUrlFor(titleArtDataUrl);
  const posterArtUrl = objectUrlFor(posterArtDataUrl);
  const taskMapArtUrl = objectUrlFor(taskMapArtDataUrl);

  if (previous?.observer) previous.observer.disconnect();
  if (previous?.rootObserver) previous.rootObserver.disconnect();
  if (previous?.resizeObserver) previous.resizeObserver.disconnect();
  if (previous?.timer) clearInterval(previous.timer);
  if (previous?.scheduler?.timeout) clearTimeout(previous.scheduler.timeout);
  if (previous?.scheduler?.frame != null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(previous.scheduler.frame);
  }
  if (previous?.routeMutation?.timeout) clearTimeout(previous.routeMutation.timeout);
  if (previous?.analysisTimer) clearTimeout(previous.analysisTimer);
  if (previous?.resizeHandler) window.removeEventListener("resize", previous.resizeHandler);
  if (previous?.mediaHandler && previous?.mediaQuery) {
    try { previous.mediaQuery.removeEventListener("change", previous.mediaHandler); } catch {}
  }

  const cssString = (value) => JSON.stringify(String(value ?? ""));

  const setStyleProperty = (root, name, value) => {
    if (root.style.getPropertyValue(name) !== value) {
      root.style.setProperty(name, value);
      metrics.styleWrites += 1;
    }
  };

  const setAttribute = (root, name, value) => {
    const normalized = String(value);
    if (root.getAttribute(name) !== normalized) {
      root.setAttribute(name, normalized);
      metrics.attributeWrites += 1;
    }
  };

  const setTextContent = (node, value) => {
    if (node && node.textContent !== value) {
      node.textContent = value;
      metrics.textWrites += 1;
    }
  };

  const activateTaskMapEntry = (index) => {
    const labels = TASK_MAP_LABELS[index] || [];
    const editor = document.querySelector('[contenteditable="true"][role="textbox"]');
    if (!editor) return false;
    editor.focus();
    const selection = window.getSelection?.();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    const prompt = labels[0] || labels[1] || "";
    if (typeof document.execCommand === "function" && document.execCommand("insertText", false, prompt)) {
      return true;
    }
    editor.textContent = prompt;
    editor.dispatchEvent(new InputEvent("input", {
      bubbles: true,
      inputType: "insertText",
      data: prompt,
    }));
    return true;
  };

  const parseRgb = (value) => {
    if (!value || value === "transparent") return null;
    const hex = String(value).trim().match(/^#([0-9a-f]{6})$/i);
    if (hex) {
      const number = Number.parseInt(hex[1], 16);
      return { r: number >> 16, g: (number >> 8) & 255, b: number & 255 };
    }
    const m = String(value).match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const rgbString = (value) => {
    const rgb = parseRgb(value);
    return rgb ? `${Math.round(rgb.r)} ${Math.round(rgb.g)} ${Math.round(rgb.b)}` : null;
  };

  const rgbToHex = ({ r, g, b }) => `#${[r, g, b]
    .map((value) => clamp(Math.round(value), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;

  const rgbToHsl = ({ r, g, b }) => {
    const values = [r, g, b].map((value) => value / 255);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const lightness = (max + min) / 2;
    if (max === min) return { h: 0, s: 0, l: lightness };
    const delta = max - min;
    const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let hue;
    if (max === values[0]) hue = (values[1] - values[2]) / delta + (values[1] < values[2] ? 6 : 0);
    else if (max === values[1]) hue = (values[2] - values[0]) / delta + 2;
    else hue = (values[0] - values[1]) / delta + 4;
    return { h: hue * 60, s: saturation, l: lightness };
  };

  const hslToRgb = ({ h, s, l }) => {
    const hue = ((h % 360) + 360) % 360 / 360;
    if (s === 0) {
      const neutral = Math.round(l * 255);
      return { r: neutral, g: neutral, b: neutral };
    }
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const channel = (offset) => {
      let t = hue + offset;
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    return { r: channel(1 / 3) * 255, g: channel(0) * 255, b: channel(-1 / 3) * 255 };
  };

  const luminance = ({ r, g, b }) => {
    const lin = [r, g, b].map((c) => {
      const x = c / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };

  /** Detect Codex app light/dark shell for CSS branching. */
  const detectShellMode = () => {
    const root = document.documentElement;
    const body = document.body;
    const cls = `${root.className || ""} ${body?.className || ""}`.toLowerCase();

    if (/\b(dark|theme-dark|appearance-dark)\b/.test(cls)) return "dark";
    if (/\b(light|theme-light|appearance-light)\b/.test(cls)) return "light";

    const dataTheme = (
      root.getAttribute("data-theme") ||
      root.getAttribute("data-appearance") ||
      root.getAttribute("data-color-mode") ||
      body?.getAttribute("data-theme") ||
      body?.getAttribute("data-appearance") ||
      ""
    ).toLowerCase();
    if (dataTheme.includes("dark")) return "dark";
    if (dataTheme.includes("light")) return "light";

    // Radios in profile menu (if present in DOM)
    const checked = document.querySelector('input[name="appearance-theme"]:checked');
    if (checked) {
      const label = (checked.getAttribute("aria-label") || checked.value || "").toLowerCase();
      if (label.includes("暗") || label.includes("dark")) return "dark";
      if (label.includes("浅") || label.includes("light")) return "light";
      if (label.includes("系统") || label.includes("system")) {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
    }

    // The skin itself declares color-scheme on :root.  Once installed,
    // reading getComputedStyle(root) directly would therefore keep `auto`
    // themes locked to the previous shell mode. Temporarily remove only our
    // own root class/attribute, sample the native computed scheme, then restore
    // synchronously. Mutation records created by this probe are drained below
    // so the root observer does not schedule a redundant ensure pass.
    try {
      const hadSkin = root.classList.contains("codex-dream-skin");
      const savedShell = root.getAttribute(SHELL_ATTR);
      samplingNativeShell = true;
      if (hadSkin) root.classList.remove("codex-dream-skin");
      if (savedShell !== null) root.removeAttribute(SHELL_ATTR);
      let colorScheme = "";
      try {
        colorScheme = getComputedStyle(root).colorScheme || "";
      } finally {
        if (hadSkin) root.classList.add("codex-dream-skin");
        if (savedShell !== null) root.setAttribute(SHELL_ATTR, savedShell);
        rootObserver?.takeRecords?.();
        samplingNativeShell = false;
      }
      if (colorScheme.includes("dark") && !colorScheme.includes("light")) return "dark";
      if (colorScheme.includes("light") && !colorScheme.includes("dark")) return "light";
    } catch {
      samplingNativeShell = false;
    }

    try {
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch {}

    // Only use surface luminance before the skin owns those surfaces. Sampling
    // our own translucent layers would create route-dependent light/dark flips.
    if (!root.classList.contains("codex-dream-skin")) {
      const samples = [
        body,
        document.querySelector("main.main-surface"),
        document.querySelector("aside.app-shell-left-panel"),
      ].filter(Boolean);
      let votesLight = 0;
      let votesDark = 0;
      for (const el of samples) {
        try {
          const rgb = parseRgb(getComputedStyle(el).backgroundColor);
          if (!rgb) continue;
          const L = luminance(rgb);
          if (L >= 0.55) votesLight += 1;
          else if (L <= 0.25) votesDark += 1;
        } catch {}
      }
      if (votesLight > votesDark) return "light";
      if (votesDark > votesLight) return "dark";
    }
    return "light";
  };

  const makeAdaptivePalette = (sample, shell) => {
    const source = sample || { r: 108, g: 126, b: 136 };
    const hsl = rgbToHsl(source);
    const hue = hsl.s < 0.12 ? 214 : hsl.h;
    const saturation = clamp(hsl.s, 0.38, 0.72);
    const accent = hslToRgb({ h: hue, s: saturation, l: shell === "light" ? 0.42 : 0.66 });
    const accentAlt = hslToRgb({ h: hue + 12, s: saturation * 0.82, l: shell === "light" ? 0.52 : 0.73 });
    const secondary = hslToRgb({ h: hue - 24, s: saturation * 0.64, l: shell === "light" ? 0.56 : 0.62 });
    const highlight = hslToRgb({ h: hue + 24, s: saturation * 0.76, l: shell === "light" ? 0.36 : 0.58 });
    const neutral = (lightness, chroma = 0.08) => rgbToHex(hslToRgb({ h: hue, s: chroma, l: lightness }));
    return shell === "light" ? {
      background: neutral(0.965, 0.07),
      panel: neutral(0.987, 0.035),
      panelAlt: neutral(0.945, 0.09),
      accent: rgbToHex(accent),
      accentAlt: rgbToHex(accentAlt),
      secondary: rgbToHex(secondary),
      highlight: rgbToHex(highlight),
      text: neutral(0.13, 0.10),
      muted: neutral(0.42, 0.08),
      line: `rgba(${Math.round(accent.r)}, ${Math.round(accent.g)}, ${Math.round(accent.b)}, .24)`,
    } : {
      background: neutral(0.055, 0.045),
      panel: neutral(0.085, 0.04),
      panelAlt: neutral(0.125, 0.05),
      accent: rgbToHex(accent),
      accentAlt: rgbToHex(accentAlt),
      secondary: rgbToHex(secondary),
      highlight: rgbToHex(highlight),
      text: neutral(0.93, 0.025),
      muted: neutral(0.69, 0.03),
      line: `rgba(${Math.round(accent.r)}, ${Math.round(accent.g)}, ${Math.round(accent.b)}, .28)`,
    };
  };

  const resolvedShell = () => {
    if (THEME.appearance === "light" || THEME.appearance === "dark") return THEME.appearance;
    // Image luminance may tune accents and scrims, but auto appearance follows
    // Codex/ChatGPT (or the OS fallback) so a bright wallpaper cannot flip a
    // native dark session back to a light shell after analysis.
    return detectShellMode();
  };

  const applyTheme = (root, shell) => {
    const colors = THEME.colors || {};
    const explicit = new Set(Array.isArray(THEME.explicitColorKeys) ? THEME.explicitColorKeys : []);
    const adaptive = makeAdaptivePalette(artAnalysis?.accentRgb, shell);
    const legacyLight = !THEME.appearance && shell === "light";
    const structural = new Set(["background", "panel", "panelAlt", "text", "muted"]);
    const pick = (name) => {
      const allowExplicit = explicit.has(name) && !(legacyLight && structural.has(name));
      return allowExplicit && typeof colors[name] === "string" ? colors[name] : adaptive[name];
    };
    const accent = pick("accent");
    const accentAlt = explicit.has("accentAlt") ? pick("accentAlt") : (explicit.has("accent") ? accent : adaptive.accentAlt);
    const variables = {
      "--ds-bg": pick("background"),
      "--ds-panel": pick("panel"),
      "--ds-panel-2": pick("panelAlt"),
      "--ds-green": accent,
      "--ds-lime": accentAlt,
      "--ds-cyan": pick("secondary"),
      "--ds-purple": pick("highlight"),
      "--ds-text": pick("text"),
      "--ds-muted": pick("muted"),
      "--ds-line": explicit.has("line") && typeof colors.line === "string" ? colors.line : adaptive.line,
    };

    for (const [name, value] of Object.entries(variables)) {
      if (typeof value === "string" && value) setStyleProperty(root, name, value);
    }
    const rgbVariables = {
      "--ds-bg-rgb": variables["--ds-bg"],
      "--ds-panel-rgb": variables["--ds-panel"],
      "--ds-panel-2-rgb": variables["--ds-panel-2"],
      "--ds-accent-rgb": variables["--ds-green"],
      "--ds-accent-alt-rgb": variables["--ds-lime"],
      "--ds-secondary-rgb": variables["--ds-cyan"],
      "--ds-highlight-rgb": variables["--ds-purple"],
      "--ds-text-rgb": variables["--ds-text"],
      "--ds-muted-rgb": variables["--ds-muted"],
      "--ds-line-rgb": variables["--ds-line"],
    };
    for (const [name, value] of Object.entries(rgbVariables)) {
      const rgb = rgbString(value);
      if (rgb) setStyleProperty(root, name, rgb);
    }
    setStyleProperty(root, "--dream-skin-name", cssString(THEME.name || "Codex Dream Skin"));
    setStyleProperty(root, "--dream-skin-tagline", cssString(THEME.tagline || "Make something wonderful."));
    setStyleProperty(root, "--dream-skin-project-prefix", cssString(THEME.projectPrefix || "选择项目 · "));
    setStyleProperty(root, "--dream-skin-project-label", cssString(THEME.projectLabel || "◉  选择项目"));
  };

  const applyArtMetadata = (root) => {
    const profile = artAnalysis || ART_METADATA;
    const inferredSafe = profile?.safeArea || "center";
    const safeArea = ART.safeArea && ART.safeArea !== "auto" ? ART.safeArea : inferredSafe;
    const canonicalSafe = ["left", "right", "center", "none"].includes(safeArea)
      ? safeArea : "center";
    const focusX = typeof ART.focusX === "number" ? ART.focusX
      : profile?.focusX ?? (safeArea === "left" ? 0.72 : safeArea === "right" ? 0.28 : 0.5);
    const focusY = typeof ART.focusY === "number" ? ART.focusY : profile?.focusY ?? 0.5;
    const taskMode = ART.taskMode && ART.taskMode !== "auto"
      ? ART.taskMode : profile?.taskMode || "ambient";
    const wide = profile?.wide || false;
    const aspect = profile?.aspect || "unknown";
    const focusXValue = `${(clamp(focusX, 0, 1) * 100).toFixed(2)}%`;
    const focusYValue = `${(clamp(focusY, 0, 1) * 100).toFixed(2)}%`;

    setAttribute(root, "data-dream-art-wide", wide ? "true" : "false");
    setAttribute(root, "data-dream-art-safe", canonicalSafe);
    setAttribute(root, "data-dream-task-mode", taskMode);
    setAttribute(root, "data-dream-art-safe-area", safeArea);
    setAttribute(root, "data-dream-art-task-mode", taskMode);
    setAttribute(root, "data-dream-art-aspect", aspect);
    setAttribute(root, "data-dream-art-ready", artAnalysis ? "true" : "false");
    setStyleProperty(root, "--dream-art-focus-x", focusXValue);
    setStyleProperty(root, "--dream-art-focus-y", focusYValue);
    setStyleProperty(root, "--dream-art-position", `${focusXValue} ${focusYValue}`);
    setStyleProperty(root, "--dream-skin-focus-x", focusXValue);
    setStyleProperty(root, "--dream-skin-focus-y", focusYValue);
    setStyleProperty(root, "--dream-skin-art-position", `${focusXValue} ${focusYValue}`);
  };

  const analyzeArt = () => new Promise((resolve) => {
    const startedAt = now();
    metrics.analysisRuns += 1;
    if (typeof window.Image !== "function" || !document?.createElement) {
      metrics.analysisMs = Number((now() - startedAt).toFixed(3));
      resolve(null);
      return;
    }
    const image = new window.Image();
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      if (analysisTimer) clearTimeout(analysisTimer);
      analysisTimer = null;
      metrics.analysisMs = Number((now() - startedAt).toFixed(3));
      resolve(value);
    };
    analysisTimer = setTimeout(() => finish(null), 6000);
    image.onerror = () => finish(null);
    image.onload = () => {
      try {
        const ratio = image.naturalWidth / image.naturalHeight;
        if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Invalid image dimensions");
        const maxDimension = 96;
        const width = Math.max(16, Math.round(ratio >= 1 ? maxDimension : maxDimension * ratio));
        const height = Math.max(16, Math.round(ratio >= 1 ? maxDimension / ratio : maxDimension));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext?.("2d", { willReadFrequently: true });
        if (!context) throw new Error("Canvas is unavailable");
        context.drawImage(image, 0, 0, width, height);
        const data = context.getImageData(0, 0, width, height).data;
        const samples = new Array(width * height);
        const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
        let lightTotal = 0;
        let count = 0;

        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const offset = (y * width + x) * 4;
            if (data[offset + 3] < 32) continue;
            const rgb = { r: data[offset], g: data[offset + 1], b: data[offset + 2] };
            const light = (0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b) / 255;
            const hsl = rgbToHsl(rgb);
            samples[y * width + x] = { light, saturation: hsl.s };
            lightTotal += light;
            count += 1;
            if (hsl.s >= 0.16 && hsl.l >= 0.16 && hsl.l <= 0.86) {
              const bin = bins[Math.min(23, Math.floor(hsl.h / 15))];
              const weight = hsl.s * (1 - Math.abs(hsl.l - 0.52) * 0.85);
              bin.weight += weight;
              bin.r += rgb.r * weight;
              bin.g += rgb.g * weight;
              bin.b += rgb.b * weight;
            }
          }
        }
        if (!count) throw new Error("Image has no visible pixels");
        const brightness = lightTotal / count;
        const information = (start, end) => {
          let total = 0;
          let totalSquared = 0;
          let edges = 0;
          let edgeCount = 0;
          let pixels = 0;
          for (let y = 0; y < height; y += 1) {
            for (let x = start; x < end; x += 1) {
              const sample = samples[y * width + x];
              if (!sample) continue;
              total += sample.light;
              totalSquared += sample.light * sample.light;
              pixels += 1;
              const previous = x > start ? samples[y * width + x - 1] : null;
              const above = y > 0 ? samples[(y - 1) * width + x] : null;
              if (previous) { edges += Math.abs(sample.light - previous.light); edgeCount += 1; }
              if (above) { edges += Math.abs(sample.light - above.light); edgeCount += 1; }
            }
          }
          const mean = pixels ? total / pixels : 0;
          const variance = pixels ? Math.max(0, totalSquared / pixels - mean * mean) : 1;
          return Math.sqrt(variance) * 0.58 + (edgeCount ? edges / edgeCount : 1) * 0.42;
        };
        const zoneWidth = Math.max(1, Math.floor(width * 0.38));
        const leftInformation = information(0, zoneWidth);
        const rightInformation = information(width - zoneWidth, width);
        let safeArea = "center";
        if (leftInformation < rightInformation * 0.86) safeArea = "left";
        else if (rightInformation < leftInformation * 0.86) safeArea = "right";

        let saliencyTotal = 0;
        let saliencyX = 0;
        let saliencyY = 0;
        for (let y = 0; y < height; y += 1) {
          for (let x = 0; x < width; x += 1) {
            const sample = samples[y * width + x];
            if (!sample) continue;
            const previous = x > 0 ? samples[y * width + x - 1] : null;
            const above = y > 0 ? samples[(y - 1) * width + x] : null;
            const edge = (previous ? Math.abs(sample.light - previous.light) : 0) +
              (above ? Math.abs(sample.light - above.light) : 0);
            const weight = 0.01 + Math.abs(sample.light - brightness) * 0.48 +
              sample.saturation * 0.34 + edge * 0.28;
            saliencyTotal += weight;
            saliencyX += (x + 0.5) / width * weight;
            saliencyY += (y + 0.5) / height * weight;
          }
        }
        let focusX = saliencyTotal ? saliencyX / saliencyTotal : 0.5;
        let focusY = saliencyTotal ? saliencyY / saliencyTotal : 0.5;
        if (safeArea === "left") focusX = Math.max(0.64, focusX);
        if (safeArea === "right") focusX = Math.min(0.36, focusX);
        focusX = clamp(focusX, 0.12, 0.88);
        focusY = clamp(focusY, 0.18, 0.82);

        const accentBin = bins.reduce((best, candidate) => candidate.weight > best.weight ? candidate : best, bins[0]);
        const accentRgb = accentBin.weight > 0 ? {
          r: accentBin.r / accentBin.weight,
          g: accentBin.g / accentBin.weight,
          b: accentBin.b / accentBin.weight,
        } : null;
        const aspect = ratio >= 2.25 ? "ultrawide" : ratio >= 1.45 ? "wide"
          : ratio >= 1.08 ? "landscape" : ratio >= 0.9 ? "square" : "portrait";
        finish({
          width: image.naturalWidth,
          height: image.naturalHeight,
          ratio,
          wide: ratio >= 1.75,
          aspect,
          brightness,
          shell: brightness >= 0.58 ? "light" : "dark",
          safeArea,
          focusX,
          focusY,
          taskMode: ratio >= 2.25 ? "banner" : "ambient",
          accentRgb,
        });
      } catch {
        finish(null);
      }
    };
    image.src = artUrl;
  });

  let chromeParts = null;
  let observedShellMain = null;
  let resizeObserver = null;

  const ensureStyle = (root) => {
    let style = ownedElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = cssText;
      style.dataset.dreamSkinVersion = VERSION;
      ownThemeNode(style);
      (document.head || root).appendChild(style);
    } else if (
      style.dataset.dreamSkinTheme !== ACTIVE_THEME_ID
      || style.dataset.dreamSkinStyleRevision !== STYLE_REVISION
    ) {
      style.textContent = cssText;
    }
    style.dataset.dreamSkinVersion = VERSION;
    style.dataset.dreamSkinTheme = ACTIVE_THEME_ID;
    style.dataset.dreamSkinStyleRevision = STYLE_REVISION;
    ownThemeNode(style);
    return style;
  };

  const applyRootState = (root) => {
    metrics.rootPasses += 1;
    ensureStyle(root);
    const shell = resolvedShell();
    setAttribute(root, SHELL_ATTR, shell);
    setAttribute(root, THEME_ATTR, ACTIVE_THEME_ID);
    setStyleProperty(root, "--dream-skin-art", `url("${artUrl}")`);
    applyTheme(root, shell);
    applyArtMetadata(root);
    root.classList.add("codex-dream-skin");
    return shell;
  };

  const SUMMARY_LABELS = new Map([
    ["output", "output"], ["outputs", "output"],
    ["source", "sources"], ["sources", "sources"],
    ["background process", "processes"], ["background processes", "processes"],
    ["\u8f93\u51fa", "output"], ["\u8f38\u51fa", "output"],
    ["\u6765\u6e90", "sources"], ["\u4f86\u6e90", "sources"],
    ["\u540e\u53f0\u8fdb\u7a0b", "processes"], ["\u5f8c\u53f0\u7a0b\u5e8f", "processes"],
    ["\u51fa\u529b", "output"], ["\u30bd\u30fc\u30b9", "sources"],
    ["\u30d0\u30c3\u30af\u30b0\u30e9\u30a6\u30f3\u30c9\u30d7\u30ed\u30bb\u30b9", "processes"],
  ]);
  const SUMMARY_CLASSES = [
    "dream-skin-summary-output", "dream-skin-summary-sources", "dream-skin-summary-processes",
    "dream-skin-summary-section-body", "dream-skin-summary-overflow",
    "dream-skin-summary-more", "dream-skin-summary-panel",
  ];
  const HOME_LAYOUT_CLASSES = [
    "dream-skin-home-content", "dream-skin-home-hero-region",
    "dream-skin-home-hero", "dream-skin-home-title-row",
    "dream-skin-home-title-stack", "dream-skin-home-suggestions",
  ];
  const SUMMARY_MORE_PATTERN = /^(?:show\s+(?:\d+\s+)?more|view all|see all|\u518d\u663e\u793a|\u518d\u986f\u793a|\u663e\u793a\u66f4\u591a|\u986f\u793a\u66f4\u591a|\u67e5\u770b\u5168\u90e8|\u3059\u3079\u3066\u8868\u793a)/i;
  const SUMMARY_SECTION_SELECTOR = [
    '[class~="relative"][class~="z-0"][class~="flex"][class~="flex-col"][class~="pb-3"]',
    "section",
  ].join(",");
  const isSummaryPanelSurface = (node) => {
    if (!node?.classList) return false;
    if (node.classList.contains("bg-token-dropdown-background")) return true;
    return node.classList.contains("bg-surface-elevated-secondary") &&
      node.classList.contains("overflow-hidden");
  };

  const normalizedLabel = (node) => String(node?.textContent || "").trim().replace(/\s+/g, " ");
  const evaTheme = THEME.id === "preset-eva-nerv-magi-console";
  const DEFAULT_TASK_PROJECT = "MAGI运算核心";

  const selectedTaskProject = () => {
    const selected = document.querySelector('[data-app-action-sidebar-thread-selected="true"]');
    if (!selected) return DEFAULT_TASK_PROJECT;
    for (let candidate = selected.parentElement, depth = 0;
      candidate && depth < 8; candidate = candidate.parentElement, depth += 1) {
      const label = candidate.getAttribute?.("aria-label") || "";
      const match = label.match(/^(.+?)(?:中的已安排任务|中的任务)$/);
      if (match?.[1]) return match[1];
      if (candidate.hasAttribute?.("data-app-action-sidebar-project-list-id")) {
        const region = candidate.parentElement;
        const project = [...(region?.querySelectorAll?.('[data-app-action-sidebar-project-label]') || [])][0];
        if (project) return normalizedLabel(project) || DEFAULT_TASK_PROJECT;
      }
    }
    return DEFAULT_TASK_PROJECT;
  };

  const syncHomeLayoutState = (home, homeTitle) => {
    const active = new Map(HOME_LAYOUT_CLASSES.map((name) => [name, null]));
    const suggestions = home?.querySelector?.('[class~="group/home-suggestions"]') || null;
    let hero = null;
    if (home && homeTitle) {
      /* Codex moves the compact follow-up list into the composer branch after
         a suggestion is selected. Anchor the visual hierarchy to the native
         title lane instead, or that transition can misclassify the entire
         home route as the hero and collapse the composer out of view. */
      for (let candidate = homeTitle.parentElement, depth = 0;
        candidate && candidate !== home && depth < 8;
        candidate = candidate.parentElement, depth += 1) {
        const className = String(candidate.className || "");
        if (candidate.classList?.contains("relative") &&
            (className.includes("--thread-content-max-width") ||
             candidate.classList?.contains("mx-auto"))) {
          hero = candidate;
          break;
        }
      }
    }
    if (!hero && homeTitle) {
      const existingHero = home?.querySelector?.(".dream-skin-home-hero");
      if (existingHero?.contains?.(homeTitle)) hero = existingHero;
    }
    if (!hero && homeTitle) {
      for (let candidate = homeTitle.parentElement, depth = 0;
        candidate && candidate !== home && depth < 8;
        candidate = candidate.parentElement, depth += 1) {
        if (candidate.querySelector?.('[class~="group/home-suggestions"]')) {
          hero = candidate;
          break;
        }
      }
    }

    const childContaining = (parent, descendant) => {
      if (!parent || !descendant) return null;
      return [...(parent.children || [])]
        .find((child) => child === descendant || child.contains?.(descendant)) || null;
    };
    const titleRow = childContaining(hero, homeTitle);
    const titleStack = childContaining(titleRow, homeTitle);
    const heroRegion = hero?.parentElement || null;
    let homeContent = hero || null;
    while (homeContent?.parentElement && homeContent.parentElement !== home) {
      homeContent = homeContent.parentElement;
    }
    if (homeContent?.parentElement !== home) homeContent = null;

    active.set("dream-skin-home-content", homeContent);
    active.set("dream-skin-home-hero-region", heroRegion);
    active.set("dream-skin-home-hero", hero);
    active.set("dream-skin-home-title-row", titleRow);
    active.set("dream-skin-home-title-stack", titleStack);
    active.set("dream-skin-home-suggestions", suggestions);

    for (const className of HOME_LAYOUT_CLASSES) {
      const keep = active.get(className);
      for (const node of document.querySelectorAll(`.${className}`)) {
        if (node !== keep) node.classList.remove(className);
      }
      keep?.classList?.add(className);
    }
  };

  /** Add stable styling hooks to Codex's native output/source summary without
      moving nodes or intercepting their click, focus, or context-menu behavior. */
  const syncSummaryState = (scope) => {
    const active = new Map(SUMMARY_CLASSES.map((name) => [name, new Set()]));
    if (scope?.querySelectorAll) {
      const sections = new Set(scope.querySelectorAll(SUMMARY_SECTION_SELECTOR));
      for (const section of sections) {
        if (section === scope || !section.querySelector?.("button")) continue;
        const labels = section.querySelectorAll?.("h1,h2,h3,h4,[role='heading'],span,div") || [];
        const kind = [...labels]
          .map((label) => SUMMARY_LABELS.get(normalizedLabel(label).toLowerCase()))
          .find(Boolean);
        if (!kind) continue;
        active.get(`dream-skin-summary-${kind}`).add(section);
        const body = section.querySelector?.(
          '[class~="relative"][class~="z-0"][class~="overflow-hidden"]',
        );
        if (body) active.get("dream-skin-summary-section-body").add(body);
        const more = [...(section.querySelectorAll?.("button") || [])]
          .find((button) => SUMMARY_MORE_PATTERN.test(normalizedLabel(button)));
        if (more) {
          active.get("dream-skin-summary-more").add(more);
          active.get("dream-skin-summary-overflow").add(section);
        }
        for (let candidate = section.parentElement, depth = 0;
          candidate && candidate !== scope && depth < 7;
          candidate = candidate.parentElement, depth += 1) {
          if (isSummaryPanelSurface(candidate)) {
            active.get("dream-skin-summary-panel").add(candidate);
            break;
          }
        }
      }

      const summarySections = [
        ...active.get("dream-skin-summary-output"),
        ...active.get("dream-skin-summary-sources"),
        ...active.get("dream-skin-summary-processes"),
      ];
      if (summarySections.length > 1) {
        let common = summarySections[0].parentElement;
        for (let depth = 0; common && depth < 6; depth += 1, common = common.parentElement) {
          if (common !== scope && summarySections.every((section) => common.contains?.(section))) {
            let panel = common;
            for (let panelDepth = 0, candidate = common;
              candidate && candidate !== scope && panelDepth < 5;
              panelDepth += 1, candidate = candidate.parentElement) {
              if (isSummaryPanelSurface(candidate)) {
                panel = candidate;
                break;
              }
            }
            active.get("dream-skin-summary-panel").add(panel);
            break;
          }
        }
      }
    }

    for (const className of SUMMARY_CLASSES) {
      const keep = active.get(className);
      for (const node of document.querySelectorAll(`.${className}`)) {
        if (!keep.has(node)) node.classList.remove(className);
      }
      for (const node of keep) node.classList.add(className);
    }
  };

  /** Codex 26.8 no longer exposes author-role or composer surface hooks. Add
      inert semantic classes around the native nodes so presets can keep their
      approved conversation hierarchy without replacing React-owned content. */
  const syncConversationState = (scope, { isTask = false } = {}) => {
    const active = new Map(CONVERSATION_CLASSES.map((name) => [name, new Set()]));
    const thread = scope?.querySelector?.(".thread-scroll-container") || null;
    if (thread?.querySelectorAll) {
      const content = [...thread.querySelectorAll("div")].find((node) => {
        const className = String(node.className || "");
        return className.includes("--thread-content-max-width") &&
          className.includes("pb-8");
      });
      if (content) active.get("dream-skin-thread-content").add(content);

      for (const marker of thread.querySelectorAll("h4.sr-only")) {
        const label = normalizedLabel(marker);
        const message = marker.parentElement;
        if (!message) continue;
        if (label.startsWith("你说") || label.startsWith("你說")) {
          active.get("dream-skin-message").add(message);
          active.get("dream-skin-message-user").add(message);
          const bubble = message.querySelector('[class~="bg-token-foreground/5"]') ||
            [...message.querySelectorAll("div")].find((node) =>
              String(node.className || "").includes("max-w-[77%]"));
          if (bubble) {
            active.get("dream-skin-message-user-bubble").add(bubble);
            const nativeTime = [...message.querySelectorAll('[class~="text-token-text-tertiary"]')]
              .find((node) => /\d{1,2}:\d{2}/.test(normalizedLabel(node)));
            if (nativeTime) active.get("dream-skin-native-message-time").add(nativeTime);
            let meta = bubble.querySelector(":scope > .dream-skin-message-meta");
            if (meta && meta.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
              meta.remove();
              meta = null;
            }
            if (evaTheme && !meta) {
              meta = document.createElement("div");
              meta.className = "dream-skin-message-meta";
              meta.setAttribute("aria-hidden", "true");
              ownThemeNode(meta);
              meta.innerHTML = "<span></span><strong>OPERATOR 01</strong>";
              bubble.prepend(meta);
            }
            const time = normalizedLabel(nativeTime) || "20:12:04";
            const timeLabel = meta?.querySelector("span");
            if (timeLabel) timeLabel.textContent = time;
            if (meta && evaTheme) active.get("dream-skin-message-meta").add(meta);
          }
        } else if (label.startsWith("ChatGPT")) {
          active.get("dream-skin-message").add(message);
          active.get("dream-skin-message-assistant").add(message);
          let meta = message.querySelector(":scope > .dream-skin-message-meta");
          if (meta && meta.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
            meta.remove();
            meta = null;
          }
          if (evaTheme && !meta) {
            meta = document.createElement("div");
            meta.className = "dream-skin-message-meta";
            meta.setAttribute("aria-hidden", "true");
            ownThemeNode(meta);
            meta.innerHTML = "<strong>MAGI / CODEX</strong><span>RESPONSE READY</span>";
            marker.after(meta);
          }
          if (meta && evaTheme) active.get("dream-skin-message-meta").add(meta);

          let consensus = message.querySelector(":scope > .dream-skin-message-consensus");
          if (consensus && consensus.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
            consensus.remove();
            consensus = null;
          }
          if (evaTheme && !consensus) {
            consensus = document.createElement("div");
            consensus.className = "dream-skin-message-consensus";
            consensus.setAttribute("aria-hidden", "true");
            ownThemeNode(consensus);
            consensus.innerHTML = ["M-1", "B-2", "C-3"]
              .map((unit) => `<span><b>${unit}</b><i>/</i><strong>OK</strong></span>`)
              .join("");
            message.append(consensus);
          }
          if (consensus && evaTheme) active.get("dream-skin-message-consensus").add(consensus);
        }
      }
    }

    const editor = scope?.querySelector?.('[contenteditable="true"][role="textbox"]') || null;
    let composer = null;
    for (let candidate = editor, depth = 0;
      candidate && candidate !== scope && depth < 12;
      candidate = candidate.parentElement, depth += 1) {
      const className = String(candidate.className || "");
      if (className.includes("_ComposerLayoutRoot_") ||
          candidate.classList?.contains("composer-surface-chrome")) {
        composer = candidate;
        break;
      }
    }
    if (composer) {
      active.get("dream-skin-composer-surface").add(composer);
      active.get("composer-surface-chrome").add(composer);
      let meta = composer.querySelector(`:scope > .${COMPOSER_META_CLASS}`);
      if (meta && meta.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
        meta.remove();
        meta = null;
      }
      if (evaTheme && isTask && !meta) {
        meta = document.createElement("div");
        meta.className = COMPOSER_META_CLASS;
        meta.setAttribute("aria-hidden", "true");
        ownThemeNode(meta);
        meta.innerHTML = `<span><i></i><small>当前项目</small><b>${DEFAULT_TASK_PROJECT}</b></span><strong>STANDBY</strong>`;
        composer.prepend(meta);
      }
      const label = meta?.querySelector("small");
      const project = meta?.querySelector("b");
      if (evaTheme && isTask && label) label.textContent = "当前项目";
      if (evaTheme && isTask && project) project.textContent = selectedTaskProject();
      if (!evaTheme || !isTask) meta?.remove();

      // The native Add menu is rendered inside a generated ComposerTopMenu
      // wrapper whose hash changes between Codex releases. Mark its real
      // shell and surface so presets can restore contrast without disturbing
      // the React-owned list, scrolling, focus, or click behavior.
      const addMenu = [...composer.querySelectorAll("div")]
        .find((node) => String(node.className || "").includes("_ComposerTopMenuShell_"));
      const addMenuSurface = addMenu?.firstElementChild || null;
      if (addMenu && addMenuSurface) {
        active.get("dream-skin-composer-add-menu").add(addMenu);
        active.get("dream-skin-composer-add-menu-surface").add(addMenuSurface);
      }
    }

    for (const header of scope?.querySelectorAll?.(".group\\/turn-diff-header") || []) {
      const card = header.parentElement;
      if (card) active.get("dream-skin-diff-card").add(card);
    }

    // Native media cards keep the real <audio> element hidden beside the
    // transport UI. Tag that React-owned surface instead of matching its
    // generated utility classes or relying on an English filename.
    for (const audio of scope?.querySelectorAll?.("audio") || []) {
      const player = audio.parentElement;
      const progress = player?.querySelector?.('input[type="range"]');
      const header = player?.firstElementChild;
      const icon = header?.firstElementChild;
      const controls = header?.lastElementChild;
      if (!player || !progress || !controls?.querySelector?.("button")) continue;
      active.get("dream-skin-audio-player").add(player);
      active.get("dream-skin-audio-progress").add(progress);
      if (icon?.querySelector?.("svg")) active.get("dream-skin-audio-icon").add(icon);
      active.get("dream-skin-audio-controls").add(controls);
    }

    // Website references and compact direction cards use generated utility
    // classes that change between Codex releases. Their native actions are a
    // more stable landmark, so tag the closest rounded multi-element surface.
    const resourceActionLabels = ["打开方式", "调整方向", "Open with", "Adjust direction"];
    for (const action of scope?.querySelectorAll?.("button, a, [role='button']") || []) {
      const label = `${action.textContent || ""} ${action.getAttribute?.("aria-label") || ""}`.trim();
      if (!resourceActionLabels.some((candidate) => label.includes(candidate))) continue;
      let card = null;
      for (let candidate = action.parentElement, depth = 0;
        candidate && candidate !== scope && depth < 8;
        candidate = candidate.parentElement, depth += 1) {
        const className = String(candidate.className || "");
        if (!className.includes("rounded") || candidate.textContent?.trim() === action.textContent?.trim()) continue;
        card = candidate;
        break;
      }
      if (!card) continue;
      active.get("dream-skin-resource-card").add(card);
      const icon = card.querySelector("svg")?.parentElement;
      if (icon && icon !== card) active.get("dream-skin-resource-card-icon").add(icon);
    }

    for (const className of CONVERSATION_CLASSES) {
      const keep = active.get(className);
      for (const node of document.querySelectorAll(`.${className}`)) {
        if (!keep.has(node)) {
          if (className === "dream-skin-message-meta" ||
              className === "dream-skin-message-consensus") node.remove();
          else node.classList.remove(className);
        }
      }
      for (const node of keep) node.classList.add(className);
    }
    for (const meta of document.querySelectorAll(`.${COMPOSER_META_CLASS}`)) {
      if (meta.parentElement !== composer) meta.remove();
    }
  };

  const syncSidebarState = ({ isHome = false } = {}) => {
    const active = new Map(SIDEBAR_CLASSES.map((name) => [name, new Set()]));
    const expandPattern = /^(?:展开显示|展開顯示|显示更多|顯示更多|show more)$/i;
    for (const button of document.querySelectorAll("aside.app-shell-left-panel button")) {
      if (expandPattern.test(normalizedLabel(button))) {
        active.get("dream-skin-sidebar-expand").add(button);
      }
    }
    const modeToggle = document.querySelector(
      'aside.app-shell-left-panel button[aria-label^="切换模式"]',
    );
    const brandHost = modeToggle?.parentElement || null;
    if (evaTheme && isHome && brandHost) {
      active.get("dream-skin-eva-sidebar-brand").add(brandHost);
      let subtitle = brandHost.querySelector(":scope > .dream-skin-eva-sidebar-subtitle");
      if (subtitle && subtitle.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
        subtitle.remove();
        subtitle = null;
      }
      if (!subtitle) {
        subtitle = document.createElement("span");
        subtitle.className = "dream-skin-eva-sidebar-subtitle";
        subtitle.setAttribute("aria-hidden", "true");
        ownThemeNode(subtitle);
        subtitle.textContent = "MAGI SYSTEM / CODEX";
        brandHost.appendChild(subtitle);
      }
      brandHost.querySelector(":scope > .dream-skin-eva-sidebar-sector")?.remove();
    } else {
      document.querySelectorAll(
        ".dream-skin-eva-sidebar-subtitle, .dream-skin-eva-sidebar-sector",
      ).forEach((node) => node.remove());
    }
    for (const className of SIDEBAR_CLASSES) {
      const keep = active.get(className);
      for (const node of document.querySelectorAll(`.${className}`)) {
        if (!keep.has(node)) node.classList.remove(className);
      }
      for (const node of keep) node.classList.add(className);
    }
  };

  const resolveShellMain = () => {
    const nativeSurfaces = [
      ...document.querySelectorAll('main[class*="_MainContentSurface_"]'),
    ];
    if (nativeSurfaces.length) {
      const visibleSurfaces = nativeSurfaces.filter((candidate) => {
        try {
          const box = candidate.getBoundingClientRect();
          return box.width > 0 && box.height > 0;
        } catch {
          return true;
        }
      });
      const candidates = visibleSurfaces.length ? visibleSurfaces : nativeSurfaces;
      const depth = (node) => {
        let value = 0;
        for (let candidate = node; candidate; candidate = candidate.parentElement) value += 1;
        return value;
      };
      /* New Codex builds keep the former surface as an outer application
         shell and mount the real route inside a second main with the same
         hashed class token. Prefer the deepest matching surface, not the
         first querySelector result, so route artwork and layout hooks attach
         to the node that actually owns the page content. */
      candidates.sort((left, right) => {
        if (left.contains?.(right)) return 1;
        if (right.contains?.(left)) return -1;
        return depth(right) - depth(left);
      });
      return candidates[0] || null;
    }
    return document.querySelector('main[data-dream-skin-main-surface="true"]') ||
      document.querySelector("main.main-surface") ||
      document.querySelector("main");
  };

  const syncRouteState = (shell, { layout = false } = {}) => {
    metrics.routePasses += 1;
    const root = document.documentElement;
    if (!root) return;
    shell ||= root.getAttribute(SHELL_ATTR) || resolvedShell();
    const shellMain = resolveShellMain();
    for (const candidate of document.querySelectorAll("[data-dream-skin-main-surface]")) {
      if (candidate === shellMain) continue;
      candidate.classList.remove("main-surface");
      candidate.removeAttribute("data-dream-skin-main-surface");
    }
    if (shellMain && !shellMain.classList.contains("main-surface")) {
      shellMain.classList.add("main-surface");
      shellMain.setAttribute("data-dream-skin-main-surface", "true");
    }
    const homeIndicator = document.querySelector('[data-testid="home-icon"]');
    const homeUtility = document.querySelector([
      '[data-composer-home-utility-bar-position="above"]',
      '[class*="_HomeUtilityBar_"]',
      '[class*="_homeUtilityBar_"]',
    ].join(","));
    const roleMains = [...document.querySelectorAll('[role="main"]')];
    const routeCandidates = [...new Set([...roleMains, shellMain].filter(Boolean))];
    const home = homeIndicator?.closest('[role="main"]') ||
      (homeIndicator && shellMain?.contains?.(homeIndicator) ? shellMain : null) ||
      homeUtility?.closest?.('[role="main"]') ||
      (homeUtility && shellMain?.contains?.(homeUtility) ? shellMain : null) ||
      routeCandidates.find((candidate) =>
        candidate.querySelector?.('[data-feature="game-source"]') &&
        candidate.querySelector?.('.group\\\\/home-suggestions')) || null;
    for (const candidate of document.querySelectorAll('.dream-skin-home')) {
      if (candidate !== home) candidate.classList.remove("dream-skin-home");
    }
    if (home) home.classList.add("dream-skin-home");
    const task = home ? null : routeCandidates.find((candidate) =>
      candidate.querySelector?.(".thread-scroll-container") ||
      candidate.querySelector?.(".composer-surface-chrome") ||
      candidate.querySelector?.('[data-message-author-role]')) || null;
    for (const candidate of document.querySelectorAll('.dream-skin-task')) {
      if (candidate !== task) candidate.classList.remove("dream-skin-task");
    }
    if (task) task.classList.add("dream-skin-task");
    const homeTitle = home?.querySelector?.('[data-feature="game-source"]') || null;
    let titleArtNode = ownedElementById(TITLE_ART_ID);
    if (homeTitle && titleArtUrl) {
      if (!titleArtNode || titleArtNode.parentElement !== homeTitle) {
        titleArtNode?.remove();
        titleArtNode = document.createElement("img");
        titleArtNode.id = TITLE_ART_ID;
        titleArtNode.className = "dream-skin-home-title-art";
        titleArtNode.alt = "";
        titleArtNode.draggable = false;
        titleArtNode.setAttribute("aria-hidden", "true");
        titleArtNode.setAttribute("decoding", "async");
        ownThemeNode(titleArtNode);
        homeTitle.appendChild(titleArtNode);
      }
      if (titleArtNode.src !== titleArtUrl) titleArtNode.src = titleArtUrl;
    } else {
      titleArtNode?.remove();
      titleArtNode = null;
    }
    for (const candidate of document.querySelectorAll('.dream-skin-home-title-source')) {
      if (candidate !== homeTitle || !titleArtNode) {
        candidate.classList.remove("dream-skin-home-title-source");
      }
    }
    if (homeTitle && titleArtNode) homeTitle.classList.add("dream-skin-home-title-source");
    let evaHomeSubtitle = ownedElementById(EVA_HOME_SUBTITLE_ID);
    if (evaTheme && homeTitle) {
      if (!evaHomeSubtitle || evaHomeSubtitle.parentElement !== homeTitle) {
        evaHomeSubtitle?.remove();
        evaHomeSubtitle = document.createElement("div");
        evaHomeSubtitle.id = EVA_HOME_SUBTITLE_ID;
        evaHomeSubtitle.className = "dream-skin-eva-home-subtitle";
        evaHomeSubtitle.setAttribute("aria-hidden", "true");
        const status = document.createElement("strong");
        status.textContent = "第壹管制区已连接。";
        const detail = document.createElement("span");
        detail.textContent = "任务内容将由三重独立演算单元并行校验。";
        evaHomeSubtitle.append(status, detail);
        ownThemeNode(evaHomeSubtitle);
        homeTitle.appendChild(evaHomeSubtitle);
      }
    } else {
      evaHomeSubtitle?.remove();
      evaHomeSubtitle = null;
    }
    syncHomeLayoutState(home, homeTitle);
    const suggestions = home?.querySelector?.('[class~="group/home-suggestions"]') || null;
    let repairFallback = suggestions?.querySelector?.(`.${ARKNIGHTS_REPAIR_FALLBACK_CLASS}`) || null;
    const compactSuggestionListActive = Boolean(
      suggestions?.querySelector?.(`button[class~="${SUGGESTION_LIST_ITEM_CLASS}"]`),
    );
    const nativePrimarySuggestionButtons = suggestions
      ? [...suggestions.querySelectorAll("button")].filter((button) => (
        !button.classList.contains(SUGGESTION_LIST_ITEM_CLASS) &&
        !button.closest?.(`.${ARKNIGHTS_REPAIR_FALLBACK_CLASS}`)
      ))
      : [];
    const needsRepairFallback = Boolean(
      THEME.id === "preset-arknights-all-lives-journey" &&
      titleArtUrl &&
      !compactSuggestionListActive &&
      nativePrimarySuggestionButtons.length === 3,
    );
    if (needsRepairFallback && !repairFallback) {
      const sampleButton = nativePrimarySuggestionButtons.at(-1) || null;
      const sampleWrapper = sampleButton?.parentElement || null;
      const nativeGrid = sampleWrapper?.parentElement || null;
      if (sampleButton && sampleWrapper && nativeGrid) {
        repairFallback = sampleWrapper.cloneNode(false);
        repairFallback.classList.add(ARKNIGHTS_REPAIR_FALLBACK_CLASS);
        repairFallback.removeAttribute("id");
        ownThemeNode(repairFallback);

        const repairButton = sampleButton.cloneNode(false);
        repairButton.removeAttribute("id");
        repairButton.removeAttribute("aria-describedby");
        repairButton.setAttribute("aria-label", TASK_MAP_LABELS[3][0]);
        repairButton.setAttribute("title", TASK_MAP_LABELS[3][0]);
        repairButton.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          void activateTaskMapEntry(3);
        });
        const accessibleLabel = document.createElement("span");
        accessibleLabel.textContent = TASK_MAP_LABELS[3][0];
        repairButton.appendChild(accessibleLabel);
        repairFallback.appendChild(repairButton);
        nativeGrid.appendChild(repairFallback);
      }
    } else if (!needsRepairFallback && repairFallback) {
      repairFallback.remove();
      repairFallback = null;
    }
    const primarySuggestionButtons = [
      ...nativePrimarySuggestionButtons,
      ...(repairFallback ? [...repairFallback.querySelectorAll("button")] : []),
    ].slice(0, 4);
    const suggestionButtons = THEME.id === "preset-arknights-all-lives-journey" && titleArtUrl
      ? primarySuggestionButtons : [];
    const activeSuggestionArt = new Set();
    suggestionButtons.forEach((button, index) => {
      let frame = [...button.children].find((child) => child.classList?.contains(SUGGESTION_ART_CLASS));
      if (frame && frame.getAttribute?.(THEME_OWNER_ATTR) !== ACTIVE_THEME_ID) {
        frame.remove();
        frame = null;
      }
      if (!frame) {
        frame = document.createElement("span");
        frame.className = SUGGESTION_ART_CLASS;
        frame.setAttribute("aria-hidden", "true");
        ownThemeNode(frame);
        const image = document.createElement("img");
        image.alt = "";
        image.draggable = false;
        image.setAttribute("aria-hidden", "true");
        image.setAttribute("decoding", "async");
        frame.appendChild(image);
        button.appendChild(frame);
      }
      frame.setAttribute("data-dream-suggestion-index", String(index + 1));
      const image = frame.querySelector("img");
      if (image && image.src !== titleArtUrl) image.src = titleArtUrl;
      activeSuggestionArt.add(frame);
    });
    for (const frame of document.querySelectorAll(`.${SUGGESTION_ART_CLASS}`)) {
      if (!activeSuggestionArt.has(frame)) frame.remove();
    }
    let taskMapShell = ownedElementById(TASK_MAP_SHELL_ID);
    let taskMapNode = ownedElementById(TASK_MAP_ART_ID);
    let dogmaLabel = ownedElementById(EVA_DOGMA_LABEL_ID);
    const taskMapActive = Boolean(taskMapArtUrl && suggestions && shellMain);
    if (taskMapActive) {
      if (!taskMapShell || taskMapShell.parentElement !== shellMain) {
        taskMapShell?.remove();
        taskMapShell = document.createElement("div");
        taskMapShell.id = TASK_MAP_SHELL_ID;
        taskMapShell.className = "dream-skin-home-task-map";
        taskMapShell.setAttribute("aria-label", "MAGI 作战入口");
        ownThemeNode(taskMapShell);
        shellMain.appendChild(taskMapShell);
      }
      if (!taskMapNode || taskMapNode.parentElement !== taskMapShell) {
        taskMapNode?.remove();
        taskMapNode = document.createElement("img");
        taskMapNode.id = TASK_MAP_ART_ID;
        taskMapNode.className = "dream-skin-home-task-map-art";
        taskMapNode.alt = "";
        taskMapNode.draggable = false;
        taskMapNode.setAttribute("aria-hidden", "true");
        taskMapNode.setAttribute("decoding", "async");
        ownThemeNode(taskMapNode);
        taskMapShell.appendChild(taskMapNode);
      }
      if (taskMapNode.src !== taskMapArtUrl) taskMapNode.src = taskMapArtUrl;
      if (evaTheme && (!dogmaLabel || dogmaLabel.parentElement !== taskMapShell)) {
        dogmaLabel?.remove();
        dogmaLabel = document.createElement("div");
        dogmaLabel.id = EVA_DOGMA_LABEL_ID;
        dogmaLabel.className = "dream-skin-eva-dogma-label";
        dogmaLabel.setAttribute("aria-hidden", "true");
        const facility = document.createElement("b");
        facility.textContent = "NERV CENTRAL DOGMA";
        const terminal = document.createElement("span");
        terminal.textContent = "TERMINAL 01";
        dogmaLabel.append(facility, terminal);
        ownThemeNode(dogmaLabel);
        taskMapShell.appendChild(dogmaLabel);
      }
      const taskMapEntries = [...taskMapShell.querySelectorAll("button[data-dream-task-map-index]")];
      if (taskMapEntries.length !== TASK_MAP_LABELS.length) {
        taskMapEntries.forEach((entry) => entry.remove());
        TASK_MAP_LABELS.forEach(([nativeLabel, displayLabel], index) => {
          const entry = document.createElement("button");
          entry.type = "button";
          entry.setAttribute("data-dream-task-map-index", String(index + 1));
          entry.setAttribute("aria-label", displayLabel);
          entry.title = displayLabel;
          ownThemeNode(entry);
          entry.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            void activateTaskMapEntry(index);
          });
          taskMapShell.appendChild(entry);
        });
      }
    } else {
      dogmaLabel?.remove();
      dogmaLabel = null;
      taskMapShell?.remove();
      taskMapShell = null;
      taskMapNode?.remove();
      taskMapNode = null;
    }
    for (const candidate of document.querySelectorAll(".dream-skin-home-task-map-active")) {
      if (candidate !== suggestions || !taskMapActive) {
        candidate.classList.remove("dream-skin-home-task-map-active");
      }
    }
    suggestions?.classList?.toggle("dream-skin-home-task-map-active", taskMapActive);
    primarySuggestionButtons.forEach((button) => button.removeAttribute("data-dream-task-map-index"));
    if (taskMapActive && taskMapShell) {
      const mapBox = suggestions.getBoundingClientRect();
      const mainBox = shellMain.getBoundingClientRect();
      setStyleProperty(taskMapShell, "left", `${Math.round(mapBox.left - mainBox.left)}px`);
      setStyleProperty(taskMapShell, "top", `${Math.round(mapBox.top - mainBox.top)}px`);
      setStyleProperty(taskMapShell, "width", `${Math.round(mapBox.width)}px`);
      setStyleProperty(taskMapShell, "height", `${Math.round(mapBox.height)}px`);
    }

    let posterNode = ownedElementById(POSTER_ART_ID);
    const posterRoute = home ? "home" : task ? "task" : "hidden";
    if (posterArtUrl && shellMain && posterRoute !== "hidden") {
      if (!posterNode || posterNode.parentElement !== shellMain) {
        posterNode?.remove();
        posterNode = document.createElement("img");
        posterNode.id = POSTER_ART_ID;
        posterNode.className = "dream-skin-poster-art";
        posterNode.alt = "";
        posterNode.draggable = false;
        posterNode.setAttribute("aria-hidden", "true");
        posterNode.setAttribute("decoding", "async");
        ownThemeNode(posterNode);
        shellMain.appendChild(posterNode);
      }
      if (posterNode.src !== posterArtUrl) posterNode.src = posterArtUrl;
      posterNode.setAttribute("data-dream-poster-route", posterRoute);
    } else {
      posterNode?.remove();
      posterNode = null;
    }
    const homeUtilityBars = new Set(home
      ? home.querySelectorAll([
        '[data-composer-home-utility-bar-position="above"]',
        '[class*="_HomeUtilityBar_"]',
        '[class*="_homeUtilityBar_"]',
      ].join(","))
      : []);
    for (const candidate of document.querySelectorAll(".dream-skin-home-utility")) {
      if (!homeUtilityBars.has(candidate)) candidate.classList.remove("dream-skin-home-utility");
    }
    for (const candidate of homeUtilityBars) {
      candidate.classList.add("dream-skin-home-utility");
      const projectControl = candidate.querySelector('[data-composer-navigation-target="workspace-project"]');
      if (!projectControl) continue;
      const projectValue = projectControl.querySelector('[data-tooltip-visibility-target="true"]');
      const nativeProject = normalizedLabel(projectValue);
      projectControl.setAttribute(
        "data-dream-project-name",
        nativeProject && nativeProject !== "选择项目"
          ? nativeProject
          : (evaTheme ? DEFAULT_TASK_PROJECT : "选择项目"),
      );
    }

    syncSummaryState(shellMain);
    syncConversationState(task || shellMain, { isTask: Boolean(task) });
    syncSidebarState({ isHome: Boolean(home) });
    if (!shellMain || !document.body) return;
    if (observedShellMain !== shellMain) {
      resizeObserver?.disconnect();
      resizeObserver?.observe(shellMain);
      observedShellMain = shellMain;
      layout = true;
    }
    shellMain.classList.toggle("dream-skin-home-shell", Boolean(home));
    let chrome = ownedElementById(CHROME_ID);
    let created = false;
    if (!chrome || chrome.parentElement !== document.body) {
      chrome?.remove();
      chrome = document.createElement("div");
      chrome.id = CHROME_ID;
      chrome.setAttribute("aria-hidden", "true");
      ownThemeNode(chrome);
      chrome.innerHTML = `
        <div class="dream-skin-brand">
          <span class="dream-skin-portal-mark">◉</span>
          <span><b></b><small></small></span>
        </div>
        <div class="dream-skin-status"><i></i><span></span></div>
        <div class="dream-skin-quote"></div>
        <div class="dream-skin-particles"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="dream-skin-orbit"></div>`;
      document.body.appendChild(chrome);
      created = true;
      chromeParts = null;
    }
    ownThemeNode(chrome);
    chrome.dataset.dreamSkinTheme = ACTIVE_THEME_ID;
    const evaHomeHud = chrome.querySelector(".dream-skin-eva-home-hud");
    if (evaTheme && !evaHomeHud) {
      chrome.querySelector(".dream-skin-status")?.insertAdjacentHTML("afterend", `
        <div class="dream-skin-eva-home-hud">
          <div class="dream-skin-eva-home-rail">
            <b>NERV 控制台 / 第壹管制区</b>
            <span>MAGI 3/3　 LOCAL LINK</span>
          </div>
          <div class="dream-skin-eva-authorized"><span>NERV<br>AUTHORIZED<br>PERSONNEL</span></div>
          <section class="dream-skin-eva-magi">
            <header><b>MAGI SYSTEM</b><span>DECISION SUPPORT / 3</span></header>
            <div><em>1</em><b>MELCHIOR</b><small>SCIENTIST</small><strong>READY</strong></div>
            <div><em>2</em><b>BALTHASAR</b><small>MOTHER</small><strong>READY</strong></div>
            <div><em>3</em><b>CASPER</b><small>WOMAN</small><strong>READY</strong></div>
          </section>
        </div>`);
    } else if (!evaTheme) {
      if (typeof evaHomeHud?.remove === "function") evaHomeHud.remove();
    }
    if (evaTheme) ownThemeNode(chrome.querySelector(".dream-skin-eva-home-hud"));
    if (!chromeParts || chromeParts.chrome !== chrome) {
      chromeParts = {
        chrome,
        name: chrome.querySelector(".dream-skin-brand b"),
        subtitle: chrome.querySelector(".dream-skin-brand small"),
        status: chrome.querySelector(".dream-skin-status span"),
        quote: chrome.querySelector(".dream-skin-quote"),
      };
    }
    setTextContent(chromeParts.name, THEME.name || "Codex Dream Skin");
    setTextContent(chromeParts.subtitle, THEME.brandSubtitle || "CODEX DREAM SKIN");
    setTextContent(chromeParts.status, THEME.statusText || "DREAM SKIN ONLINE");
    setTextContent(chromeParts.quote, THEME.quote || "MAKE SOMETHING WONDERFUL");
    if (layout || created) {
      metrics.layoutReads += 1;
      const shellBox = shellMain.getBoundingClientRect();
      setStyleProperty(chrome, "left", `${Math.round(shellBox.left)}px`);
      setStyleProperty(chrome, "top", `${Math.round(shellBox.top)}px`);
      setStyleProperty(chrome, "width", `${Math.round(shellBox.width)}px`);
      setStyleProperty(chrome, "height", `${Math.round(shellBox.height)}px`);
    }
    chrome.classList.toggle("dream-skin-home-shell", Boolean(home));
    if (chrome.dataset.dreamShell !== shell) {
      chrome.dataset.dreamShell = shell;
      metrics.attributeWrites += 1;
    }
  };

  const ensure = ({ root: rootPass = true, route = true, layout = true } = {}) => {
    if (window[DISABLED_KEY]) return;
    const root = document.documentElement;
    if (!root) return;
    metrics.ensureCalls += 1;
    const shell = rootPass ? applyRootState(root) : null;
    if (route) syncRouteState(shell, { layout });
  };

  const cleanup = () => {
    const state = window[STATE_KEY];
    if (state?.installToken !== installToken) return false;
    window[DISABLED_KEY] = true;
    document.documentElement?.classList.remove("codex-dream-skin");
    document.documentElement?.removeAttribute(SHELL_ATTR);
    document.documentElement?.removeAttribute(THEME_ATTR);
    for (const name of ART_ATTRS) document.documentElement?.removeAttribute(name);
    document.documentElement?.style.removeProperty("--dream-skin-art");
    for (const name of THEME_VARIABLES) document.documentElement?.style.removeProperty(name);
    document.querySelectorAll(".dream-skin-home").forEach((node) => node.classList.remove("dream-skin-home"));
    document.querySelectorAll(".dream-skin-task").forEach((node) => node.classList.remove("dream-skin-task"));
    document.querySelectorAll(".dream-skin-home-shell").forEach((node) => node.classList.remove("dream-skin-home-shell"));
    document.querySelectorAll(".dream-skin-home-utility").forEach((node) => node.classList.remove("dream-skin-home-utility"));
    document.querySelectorAll(".dream-skin-home-title-source").forEach((node) => node.classList.remove("dream-skin-home-title-source"));
    document.querySelectorAll(".dream-skin-home-task-map-active").forEach((node) => node.classList.remove("dream-skin-home-task-map-active"));
    document.querySelectorAll("[data-dream-task-map-index]").forEach((node) => node.removeAttribute("data-dream-task-map-index"));
    document.querySelectorAll("[data-dream-skin-main-surface]").forEach((node) => {
      node.classList.remove("main-surface");
      node.removeAttribute("data-dream-skin-main-surface");
    });
    for (const className of HOME_LAYOUT_CLASSES) {
      document.querySelectorAll(`.${className}`).forEach((node) => node.classList.remove(className));
    }
    for (const className of SUMMARY_CLASSES) {
      document.querySelectorAll(`.${className}`).forEach((node) => node.classList.remove(className));
    }
    for (const className of CONVERSATION_CLASSES) {
      document.querySelectorAll(`.${className}`).forEach((node) => node.classList.remove(className));
    }
    for (const className of SIDEBAR_CLASSES) {
      document.querySelectorAll(`.${className}`).forEach((node) => node.classList.remove(className));
    }
    document.querySelectorAll(
      ".dream-skin-eva-sidebar-subtitle, .dream-skin-eva-sidebar-sector",
    ).forEach((node) => node.remove());
    document.querySelectorAll(`.${COMPOSER_META_CLASS}`).forEach((node) => node.remove());
    document.getElementById(STYLE_ID)?.remove();
    document.getElementById(CHROME_ID)?.remove();
    document.getElementById(TITLE_ART_ID)?.remove();
    document.getElementById(EVA_HOME_SUBTITLE_ID)?.remove();
    document.getElementById(POSTER_ART_ID)?.remove();
    document.getElementById(TASK_MAP_SHELL_ID)?.remove();
    document.getElementById(TASK_MAP_ART_ID)?.remove();
    document.getElementById(EVA_DOGMA_LABEL_ID)?.remove();
    document.querySelectorAll(`.${SUGGESTION_ART_CLASS}`).forEach((node) => node.remove());
    document.querySelectorAll(`[${THEME_OWNER_ATTR}]`).forEach((node) => {
      if (node.getAttribute(THEME_OWNER_ATTR) === ACTIVE_THEME_ID) node.remove();
    });
    state?.observer?.disconnect();
    state?.rootObserver?.disconnect();
    state?.resizeObserver?.disconnect();
    if (state?.timer) clearInterval(state.timer);
    if (state?.scheduler?.timeout) clearTimeout(state.scheduler.timeout);
    if (state?.scheduler?.frame != null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(state.scheduler.frame);
    }
    if (state?.routeMutation?.timeout) clearTimeout(state.routeMutation.timeout);
    if (analysisTimer) clearTimeout(analysisTimer);
    if (state?.resizeHandler) window.removeEventListener("resize", state.resizeHandler);
    if (state?.mediaHandler && state?.mediaQuery) {
      try { state.mediaQuery.removeEventListener("change", state.mediaHandler); } catch {}
    }
    if (state?.artUrl) URL.revokeObjectURL(state.artUrl);
    if (state?.titleArtUrl) URL.revokeObjectURL(state.titleArtUrl);
    if (state?.posterArtUrl) URL.revokeObjectURL(state.posterArtUrl);
    if (state?.taskMapArtUrl) URL.revokeObjectURL(state.taskMapArtUrl);
    delete window[STATE_KEY];
    return true;
  };

  const scheduler = { timeout: null, frame: null, root: false, route: false, layout: false };
  const flushScheduledEnsure = () => {
    if (scheduler.frame !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(scheduler.frame);
    }
    if (scheduler.timeout) clearTimeout(scheduler.timeout);
    scheduler.frame = null;
    scheduler.timeout = null;
    const pending = { root: scheduler.root, route: scheduler.route, layout: scheduler.layout };
    scheduler.root = false;
    scheduler.route = false;
    scheduler.layout = false;
    ensure(pending);
  };
  const scheduleEnsure = ({ root = false, route = true, layout = false } = {}) => {
    scheduler.root ||= root;
    scheduler.route ||= route;
    scheduler.layout ||= layout;
    if (scheduler.timeout || scheduler.frame !== null) return;
    if (typeof requestAnimationFrame === "function") {
      scheduler.frame = requestAnimationFrame(flushScheduledEnsure);
      scheduler.timeout = setTimeout(flushScheduledEnsure, 96);
    } else {
      scheduler.timeout = setTimeout(flushScheduledEnsure, 64);
    }
  };
  const routeMutation = { timeout: null };
  const scheduleRouteMutationEnsure = () => {
    /* React can emit dozens of child-list records while streaming one answer.
       A route is stable before its content finishes rendering, so use a short
       trailing debounce rather than restyling the complete shell every frame. */
    if (routeMutation.timeout) clearTimeout(routeMutation.timeout);
    routeMutation.timeout = setTimeout(() => {
      routeMutation.timeout = null;
      ensure({ root: false, route: true, layout: false });
    }, 120);
  };
  const observer = new MutationObserver(scheduleRouteMutationEnsure);
  rootObserver = new MutationObserver(() => {
    if (samplingNativeShell) return;
    scheduleEnsure({ root: true, route: true });
  });
  const resizeHandler = () => scheduleEnsure({ route: true, layout: true });
  if (typeof ResizeObserver === "function") {
    resizeObserver = new ResizeObserver(() => scheduleEnsure({ route: true, layout: true }));
  }

  let mediaQuery = null;
  let mediaHandler = null;
  try {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaHandler = () => scheduleEnsure({ root: true, route: true });
  } catch {}

  window[STATE_KEY] = {
    ensure,
    cleanup,
    observer,
    rootObserver,
    resizeObserver,
    timer: null,
    scheduler,
    routeMutation,
    resizeHandler,
    mediaQuery,
    mediaHandler,
    artUrl,
    titleArtUrl,
    posterArtUrl,
    taskMapArtUrl,
    installToken,
    analysis: artAnalysis,
    artMetadata: ART_METADATA,
    metrics,
    version: VERSION,
    themeId: ACTIVE_THEME_ID,
    revision: PAYLOAD_REVISION,
    detectShellMode,
  };
  const firstEnsureStartedAt = now();
  ensure({ layout: !previous || !document.getElementById(CHROME_ID) });
  metrics.firstEnsureMs = Number((now() - firstEnsureStartedAt).toFixed(3));
  if (!previousFullyCleaned && previous?.artUrl && previous.artUrl !== artUrl) {
    URL.revokeObjectURL(previous.artUrl);
  }
  if (!previousFullyCleaned && previous?.titleArtUrl && previous.titleArtUrl !== titleArtUrl) {
    URL.revokeObjectURL(previous.titleArtUrl);
  }
  if (!previousFullyCleaned && previous?.posterArtUrl && previous.posterArtUrl !== posterArtUrl) {
    URL.revokeObjectURL(previous.posterArtUrl);
  }
  if (!previousFullyCleaned && previous?.taskMapArtUrl && previous.taskMapArtUrl !== taskMapArtUrl) {
    URL.revokeObjectURL(previous.taskMapArtUrl);
  }

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  /* Forced light/dark presets never need native appearance observation. This
     also prevents transient Electron class writes from retriggering a root
     pass on every streaming update. */
  if (THEME.appearance !== "light" && THEME.appearance !== "dark") {
    rootObserver.observe(document.documentElement, {
      attributes: true,
      /* Inline style is intentionally excluded; Codex writes layout variables
         there during scroll and editor measurement. */
      attributeFilter: ["class", "data-theme", "data-appearance", "data-color-mode"],
    });
    if (document.body) {
      rootObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "data-appearance", "data-color-mode"],
      });
    }
  }
  const timer = setInterval(() => ensure(), 4000);
  window[STATE_KEY].timer = timer;
  window.addEventListener("resize", resizeHandler, { passive: true });
  if (mediaHandler && mediaQuery) {
    mediaQuery.addEventListener("change", mediaHandler);
  }
  const analysisPromise = artAnalysis ? Promise.resolve(null) : analyzeArt();
  window[STATE_KEY].analysisTimer = analysisTimer;
  analysisPromise.then((analysis) => {
    const state = window[STATE_KEY];
    if (!analysis || state?.installToken !== installToken || window[DISABLED_KEY]) return;
    artAnalysis = analysis;
    state.analysis = analysis;
    if (typeof THEME.artKey === "string") {
      analysisCache.set(THEME.artKey, analysis);
      while (analysisCache.size > 8) analysisCache.delete(analysisCache.keys().next().value);
    }
    ensure({ root: true, route: false, layout: false });
  }).catch(() => {});
  return {
    installed: true,
    version: VERSION,
    themeId: ACTIVE_THEME_ID,
    revision: PAYLOAD_REVISION,
    shell: resolvedShell(),
    analysis: artAnalysis,
  };
})(
  __DREAM_SKIN_CSS_JSON__,
  __DREAM_SKIN_ART_JSON__,
  __DREAM_SKIN_TITLE_ART_JSON__,
  __DREAM_SKIN_POSTER_ART_JSON__,
  __DREAM_SKIN_TASK_MAP_ART_JSON__,
  __DREAM_SKIN_THEME_JSON__
)
