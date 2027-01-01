const L = (name, url, key) => ({ name, url, key });
const DEFAULTS = {
  version: 1,
  general: {
    showBrand: true,
    brandText: "LibreWolf",
    image: "assets/brand/librewolf.svg",
    bg: "#0e0e0e",
    icon: "dark",
    title: "New Tab",
    instant: false,
    panelShortcut: "alt+,",
    showKeys: true,
  },
  clock: { color: "#cfcfcf", font: "", zone: "", hour12: false, date: false },
  brandStyle: { color: "#8a8a8a", font: "" },
  dateStyle: { color: "#8a8a8a", font: "" },
  groupStyle: { color: "#cfcfcf", font: "" },
  linkStyle: { color: "#8a8a8a", font: "" },
  groups: [
    {
      name: "Social",
      links: [
        L("Bluesky", "bsky.app", "b"),
        L("Reddit", "reddit.com", "r"),
        L("YouTube", "youtube.com", "y"),
      ],
    },
    {
      name: "Dev",
      links: [
        L("nixpkgs", "search.nixos.org", "n"),
        L("Arch Wiki", "wiki.archlinux.org", "a"),
        L("GitHub", "github.com", "g"),
      ],
    },
    {
      name: "Read",
      links: [
        L("Wikipedia", "wikipedia.org", "w"),
        L("Hacker News", "news.ycombinator.com", "h"),
        L("Lobsters", "lobste.rs", "l"),
      ],
    },
  ],
};
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
};
let S;
// Firefox calls the extension API browser, Chromium calls it chrome.
// On the web version neither has storage or tabs, so checks use ?. below.
const ext = globalThis.browser ?? globalThis.chrome;

const parseShortcut = (value) => {
  if (typeof value !== "string") return null;
  const parts = value.toLowerCase().split("+");
  const key = parts.pop();
  const mods = ["ctrl", "alt", "shift"].filter((m) => parts.includes(m));
  if (
    !/^[a-z0-9,.\/;\'\[\]\\`=-]$/.test(key) ||
    parts.length !== mods.length ||
    (!mods.includes("ctrl") && !mods.includes("alt"))
  )
    return null;
  return [...mods, key].join("+");
};
const formatShortcut = (combo) =>
  combo
    .split("+")
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join("+");
// e.code names the physical key, so Shift+2 is still "2", not "@"
const keyName = (e) =>
  e.code.startsWith("Digit") || e.code.startsWith("Key")
    ? e.code.slice(-1).toLowerCase()
    : e.key.toLowerCase();
const matchesShortcut = (e, combo) => {
  const parts = combo.split("+");
  return (
    keyName(e) === parts.at(-1) &&
    e.ctrlKey === parts.includes("ctrl") &&
    e.altKey === parts.includes("alt") &&
    e.shiftKey === parts.includes("shift") &&
    !e.metaKey
  );
};
// accept only known shapes, so a bad import can't break the page
function clean(data) {
  const out = structuredClone(DEFAULTS);
  for (const part of [
    "general",
    "clock",
    "brandStyle",
    "dateStyle",
    "groupStyle",
    "linkStyle",
  ])
    for (const k in out[part])
      if (typeof data?.[part]?.[k] === typeof out[part][k])
        out[part][k] = data[part][k];
  if (Array.isArray(data?.groups))
    out.groups = data.groups.map((g) => ({
      name: String(g?.name ?? ""),
      links: (Array.isArray(g?.links) ? g.links : []).map((l) =>
        L(
          String(l?.name ?? ""),
          String(l?.url ?? ""),
          String(l?.key ?? "")
            .toLowerCase()
            .slice(0, 3),
        ),
      ),
    }));
  if (
    (!out.general.image.startsWith("data:image/") &&
      out.general.image !== "assets/brand/librewolf.svg") ||
    out.general.image.length > 1.4e6
  )
    out.general.image = "";
  if (!["dark", "light"].includes(out.general.icon)) out.general.icon = "dark";
  out.general.panelShortcut = parseShortcut(out.general.panelShortcut) || "alt+,";
  for (const part of ["general", "clock", "brandStyle", "dateStyle", "groupStyle", "linkStyle"]) {
    const key = part === "general" ? "bg" : "color";
    if (/^#[0-9a-f]{3}$/i.test(out[part][key]))
      out[part][key] =
        "#" + [...out[part][key].slice(1)].map((c) => c + c).join("");
    if (!/^#[0-9a-f]{6}$/i.test(out[part][key]))
      out[part][key] = DEFAULTS[part][key];
  }
  if (
    out.clock.zone &&
    out.clock.zone !== "UTC" &&
    !Intl.supportedValuesOf("timeZone").includes(out.clock.zone)
  )
    out.clock.zone = "";
  return out;
}

const href = (url) => {
  url = url.trim();
  try {
    const u = new URL(url.includes("://") ? url : "https://" + url);
    return /^https?:$/.test(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
};
const font = (name) =>
  !name
    ? "JBM, monospace"
    : /^(monospace|serif|sans-serif)$/.test(name)
      ? name
      : `"${name.replace(/["\\]/g, "")}", JBM, monospace`;
const style = (e, s) => {
  e.style.color = s.color;
  e.style.fontFamily = font(s.font);
  return e;
};

function tick() {
  const c = S.clock,
    now = new Date();
  const fmt = (o) => {
    try {
      return new Intl.DateTimeFormat([], {
        ...o,
        timeZone: c.zone || undefined,
      }).format(now);
    } catch {
      return new Intl.DateTimeFormat([], o).format(now);
    }
  };
  $("clock").textContent = fmt({
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: c.hour12 ? "h12" : "h23",
  });
  $("date").textContent = c.date
    ? fmt({ weekday: "long", day: "numeric", month: "long" })
    : "";
}

function draw() {
  const g = S.general;
  document.querySelector('link[rel="icon"]').href =
    g.icon === "light" ? "assets/icons/icon-light.svg" : "assets/icons/icon.svg";
  document.body.style.background = g.bg;
  const [r, gr, b] = [1, 3, 5].map((i) => parseInt(g.bg.slice(i, i + 2), 16));
  document.documentElement.style.colorScheme =
    0.299 * r + 0.587 * gr + 0.114 * b > 128 ? "light" : "dark";
  document.title = g.title;
  $("brand").hidden = !g.showBrand;
  style($("brand"), S.brandStyle);
  $("brand").replaceChildren(
    ...(g.image ? [el("img", { src: g.image, alt: "" })] : []),
    g.brandText,
  );
  style($("clock"), S.clock);
  style($("date"), S.dateStyle);
  $("groups").replaceChildren(
    ...S.groups.map((group) =>
      el(
        "section",
        {},
        style(el("h2", { textContent: group.name }), S.groupStyle),
        ...group.links.map((l) => {
          const a = style(el("a", { textContent: l.name }), S.linkStyle);
          if (href(l.url)) a.href = href(l.url);
          if (g.showKeys && l.key) a.append(el("kbd", { textContent: l.key }));
          return a;
        }),
      ),
    ),
  );
  $("edit").replaceChildren(
    "edit",
    ...(g.showKeys
      ? [" ", el("kbd", { textContent: formatShortcut(g.panelShortcut) })]
      : []),
  );
  tick();
}
// extension storage when available, localStorage on the web version
const store =
  ext?.storage?.local
    ? {
        get: async () => (await ext.storage.local.get("settings")).settings,
        set: (v) => ext.storage.local.set({ settings: v }),
      }
    : {
        get: async () => JSON.parse(localStorage.getItem("settings")),
        set: async (v) => localStorage.setItem("settings", JSON.stringify(v)),
      };
let saveWarned = false;
const save = async () => {
  draw();
  try {
    await store.set(S);
  } catch {
    if (!saveWarned) {
      saveWarned = true;
      alert(
        "Settings could not be saved. Storage may be full, try a smaller brand image.",
      );
    }
  }
};

function field(label, obj, key, type = "text", extra = {}) {
  const box = type === "checkbox";
  const { list, after, ...rest } = extra;
  const input = el("input", {
    type,
    ariaLabel: label,
    ...rest,
    [box ? "checked" : "value"]: obj[key],
  });
  input.oninput = () => {
    obj[key] = box ? input.checked : input.value;
    save();
    after?.();
  };
  if (list) input.setAttribute("list", list);
  if (type === "color") {
    // The picker popup anchors to the input, and at the panel's right edge
    // it can open off screen. Keep the input hidden further left and let a
    // swatch button open it, so the popup has room.
    const swatch = el("button", {
      type: "button",
      className: "swatch",
      ariaLabel: label,
      title: label,
      onclick: () =>
        input.showPicker ? input.showPicker() : input.click(),
    });
    swatch.style.background = obj[key];
    input.className = "anchor";
    input.tabIndex = -1;
    input.setAttribute("aria-hidden", "true");
    input.removeAttribute("aria-label");
    const update = input.oninput;
    input.oninput = () => {
      swatch.style.background = input.value;
      update();
    };
    return el("label", { className: "color" }, label, swatch, input);
  }
  return el("label", {}, label, input);
}
const btn = (textContent, onclick, title = textContent, disabled = false) =>
  el("button", { type: "button", textContent, onclick, title, ariaLabel: title, disabled });
const change = (fn) => {
  fn();
  save();
  panel();
};
const moves = (list, i, name) =>
  [
    ["↑", -1, "Move up"],
    ["↓", 1, "Move down"],
  ]
    .map(([t, d, title]) =>
      btn(
        t,
        () => {
          if (list[i + d])
            change(() => ([list[i], list[i + d]] = [list[i + d], list[i]]));
        },
        `${title} ${name}`.trim(),
        !list[i + d],
      ),
    )
    .concat(
      btn("×", () => change(() => list.splice(i, 1)), `Remove ${name}`.trim()),
    );
const relabelMoves = (buttons, name) => {
  const titles = ["Move up", "Move down", "Remove"];
  buttons.forEach((b, i) => {
    b.title = `${titles[i]} ${name}`.trim();
    b.setAttribute("aria-label", b.title);
  });
};
const look = (s) => [
  field("Color", s, "color", "color"),
  field("Font", s, "font", "text", {
    list: "fonts",
    placeholder: "JetBrains Mono",
  }),
];

function bound(obj, key, placeholder, className = "", after = () => {}, label = placeholder) {
  const i = el("input", {
    value: obj[key],
    placeholder,
    className,
    ariaLabel: label,
  });
  i.oninput = () => {
    obj[key] =
      className === "key"
        ? i.value.toLowerCase().replace(/[^a-z0-9]/g, "")
        : i.value;
    if (className === "key") i.value = obj[key];
    save();
    after();
  };
  return i;
}
function flagKeys() {
  const all = [...$("panel").querySelectorAll(".key")];
  all.forEach((i) => {
    i.classList.toggle(
      "bad",
      !!i.value && all.filter((o) => o.value === i.value).length > 1,
    );
  });
}

function panel() {
  const g = S.general,
    top = $("panel").scrollTop,
    focused = document.activeElement,
    focusLabel =
      focused && $("panel").contains(focused)
        ? focused.getAttribute("aria-label")
        : null,
    focusIndex = focusLabel
      ? [...$("panel").querySelectorAll("[aria-label]")]
          .filter((e) => e.getAttribute("aria-label") === focusLabel)
          .indexOf(focused)
      : -1;
  const zone = el(
    "select",
    { ariaLabel: "Timezone" },
    el("option", { value: "", textContent: "System" }),
    ...Intl.supportedValuesOf("timeZone").map((z) =>
      el("option", { value: z, textContent: z }),
    ),
  );
  zone.value = S.clock.zone;
  zone.onchange = () => {
    S.clock.zone = zone.value;
    save();
  };
  const icon = el(
    "select",
    { ariaLabel: "Icon" },
    el("option", { value: "dark", textContent: "Dark" }),
    el("option", { value: "light", textContent: "Light" }),
  );
  icon.value = g.icon;
  icon.onchange = () => {
    g.icon = icon.value;
    save();
  };
  const title = el(
    "select",
    { ariaLabel: "Tab title" },
    el("option", { value: "New Tab", textContent: "New Tab" }),
    el("option", { value: "new tab", textContent: "new tab" }),
  );
  title.value = g.title;
  title.onchange = () => {
    g.title = title.value;
    save();
  };

  const shortcutNote = el("small", {
    textContent: "Click, then press the keys. Needs Ctrl or Alt.",
  });
  const shortcut = el("input", {
    type: "text",
    ariaLabel: "Panel shortcut",
    readOnly: true,
    value: formatShortcut(g.panelShortcut),
  });
  shortcut.onfocus = () => {
    shortcut.value = "Press keys...";
    shortcut.classList.remove("bad");
  };
  shortcut.onblur = () => {
    shortcut.value = formatShortcut(g.panelShortcut);
    shortcut.classList.remove("bad");
    shortcutNote.textContent = "Click, then press the keys. Needs Ctrl or Alt.";
  };
  shortcut.onkeydown = (e) => {
    if (e.key === "Tab") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") return shortcut.blur();
    // modifier-only presses and the Windows/Command key never record
    if (["Control", "Alt", "Shift", "Meta"].includes(e.key) || e.metaKey)
      return;
    const reject = (why) => {
      shortcut.classList.add("bad");
      shortcutNote.textContent = why;
    };
    if (!/^[a-z0-9,.\/;'[\]\\`=-]$/.test(keyName(e)))
      return reject("Use a letter, digit, or punctuation key with Ctrl or Alt.");
    if (!e.ctrlKey && !e.altKey) {
      const key = keyName(e);
      const clash = S.groups
        .flatMap((x) => x.links)
        .some((l) => l.key === key || l.key.startsWith(key));
      return reject(
        clash
          ? "That key is already a link shortcut. Add Ctrl or Alt."
          : "Add Ctrl or Alt, plain keys are for link shortcuts.",
      );
    }
    const combo = parseShortcut(
      [
        e.ctrlKey && "ctrl",
        e.altKey && "alt",
        e.shiftKey && "shift",
        keyName(e),
      ]
        .filter(Boolean)
        .join("+"),
    );
    g.panelShortcut = combo;
    save();
    shortcut.blur();
  };

  const file = (accept, onpick) => {
    const i = el("input", { type: "file", accept, hidden: true });
    i.onchange = () => i.files[0] && onpick(i.files[0]);
    return i;
  };
  const image = file("image/*", (f) => {
    if (f.size > 1e6) return alert("Choose an image under 1 MB.");
    const r = new FileReader();
    r.onload = () => change(() => (g.image = r.result));
    r.readAsDataURL(f);
  });
  const load = file(".json", async (f) => {
    try {
      const data = JSON.parse(await f.text());
      if (data.version !== 1) throw 0;
      change(() => (S = clean(data)));
    } catch {
      alert("That file isn’t a settings export from this add-on.");
    }
  });
  const exportJson = () =>
    el("a", {
      download: "yams.json",
      href: URL.createObjectURL(
        new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }),
      ),
    }).click();

  const headings = S.groups.map((x) => el("p", { textContent: x.name }));
  $("panel").replaceChildren(
    el(
      "button",
      { type: "button", className: "close", onclick: toggle, title: "Close", ariaLabel: "Close" },
      "Close",
      ...(g.showKeys ? [" ", el("kbd", { textContent: "Esc" })] : []),
    ),
    el(
      "datalist",
      { id: "fonts" },
      ...["monospace", "serif", "sans-serif"].map((value) =>
        el("option", { value }),
      ),
    ),
    el("h3", { textContent: "General" }),
    field("Show brand", g, "showBrand", "checkbox", { after: () => panel() }),
    ...(g.showBrand
      ? [
          field("Brand text", g, "brandText"),
          el(
            "div",
            { className: "row" },
            btn("Choose image", () => image.click()),
            btn("Remove image", () => change(() => (g.image = "")), "Remove image", !g.image),
            image,
          ),
          field("Brand color", S.brandStyle, "color", "color"),
          field("Brand font", S.brandStyle, "font", "text", {
            list: "fonts",
            placeholder: "JetBrains Mono",
          }),
        ]
      : []),
    field("Background", g, "bg", "color"),
    el("label", {}, "Icon", icon),
    el("label", {}, "Tab title", title),
    el("h3", { textContent: "Shortcuts" }),
    ...(ext?.tabs
      ? [
          field("Instant shortcuts", g, "instant", "checkbox"),
          el("small", {
            textContent:
              "Focus the page on new tabs. Press Ctrl+L to type an address.",
          }),
        ]
      : []),
    field("Show shortcut letters", g, "showKeys", "checkbox", {
      after: () => panel(),
    }),
    el("label", {}, "Panel shortcut", shortcut),
    shortcutNote,
    el("h3", { textContent: "Clock" }),
    ...look(S.clock),
    el("label", {}, "Timezone", zone),
    field("12-hour", S.clock, "hour12", "checkbox"),
    field("Show date", S.clock, "date", "checkbox", {
      after: () => panel(),
    }),
    ...(S.clock.date
      ? [
          field("Date color", S.dateStyle, "color", "color"),
          field("Date font", S.dateStyle, "font", "text", {
            list: "fonts",
            placeholder: "JetBrains Mono",
          }),
        ]
      : []),
    el("h3", { textContent: "Groups" }),
    ...look(S.groupStyle),
    ...S.groups.map((x, i) => {
      const buttons = moves(S.groups, i, x.name || "group");
      return el(
        "div",
        { className: "row" },
        bound(x, "name", "Group name", "", () => {
          headings[i].textContent = x.name;
          relabelMoves(buttons, x.name || "group");
        }),
        ...buttons,
      );
    }),
    btn("Add group", () =>
      change(() => S.groups.push({ name: "New group", links: [] })),
    ),
    el("h3", { textContent: "Links" }),
    ...look(S.linkStyle),
    ...S.groups.flatMap((x, i) => [
      headings[i],
      ...x.links.flatMap((l, i) => {
        const buttons = moves(x.links, i, l.name || "link");
        const keyInput = bound(l, "key", "Key", "key", flagKeys, `Key for ${l.name || "link"}`);
        const urlInput = bound(l, "url", "https://…", "", () => {}, `URL for ${l.name || "link"}`);
        const nameInput = bound(l, "name", "Name", "", () => {
          const name = l.name || "link";
          nameInput.setAttribute("aria-label", `Name for ${name}`);
          keyInput.setAttribute("aria-label", `Key for ${name}`);
          urlInput.setAttribute("aria-label", `URL for ${name}`);
          relabelMoves(buttons, name);
        }, `Name for ${l.name || "link"}`);
        return [
          el("div", { className: "row" }, nameInput, keyInput, ...buttons),
          el("div", { className: "row" }, urlInput),
        ];
      }),
      btn(
        "Add link",
        () => change(() => x.links.push(L("", "", ""))),
        "Add link",
      ),
    ]),
    el("h3", { textContent: "Backup" }),
    el(
      "div",
      { className: "row" },
      btn("Export", exportJson),
      btn("Import", () => load.click()),
      btn("Reset colors", () =>
        change(() => {
          for (const p of [
            "clock",
            "brandStyle",
            "dateStyle",
            "groupStyle",
            "linkStyle",
          ])
            S[p].color = DEFAULTS[p].color;
          g.bg = DEFAULTS.general.bg;
        }),
      ),
      load,
    ),
    el(
      "small",
      { className: "credit" },
      "YAMS by ",
      el("a", {
        href: "https://github.com/radwire",
        target: "_blank",
        rel: "noreferrer",
        textContent: "radwire",
      }),
      " \u00b7 ",
      el("a", {
        href: "https://github.com/radwire/yams",
        target: "_blank",
        rel: "noreferrer",
        textContent: "Source code",
      }),
    ),
  );
  $("panel")
    .querySelectorAll(".key")
    .forEach((i) => (i.maxLength = 3));
  flagKeys();
  $("panel").scrollTop = top;
  if (focusLabel)
    [...$("panel").querySelectorAll("[aria-label]")]
      .filter((e) => e.getAttribute("aria-label") === focusLabel)
      [focusIndex]?.focus();
}
function toggle() {
  const open = $("panel").hidden;
  if (open) panel();
  $("panel").hidden = !open;
  document.body.classList.toggle("open", open);
  $("edit").hidden = open;
  $("edit").setAttribute("aria-expanded", String(open));
  if (open) $("panel").querySelector(".close")?.focus();
  else $("edit").focus();
}
// clicking anywhere outside the panel closes it
addEventListener("pointerdown", (e) => {
  if (e.button === 0 && !$("panel").hidden && !$("panel").contains(e.target))
    toggle();
});

// shortcuts: wait only when another key starts the same way
let typed = "",
  timer;
const reset = () => {
  clearTimeout(timer);
  typed = "";
};
addEventListener("keydown", (e) => {
  if (S && matchesShortcut(e, S.general.panelShortcut)) {
    e.preventDefault();
    toggle();
    return reset();
  }
  if (e.key === "Escape") {
    if (!$("panel").hidden) toggle();
    return reset();
  }
  // link shortcuts work with the panel open too, just not while typing in a field
  const typing = e.target.closest?.(
    "input:not([type=checkbox]):not([type=color]), select, textarea, [contenteditable]",
  );
  if (
    !S ||
    typing ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.repeat ||
    !/^[a-z0-9]$/i.test(e.key)
  )
    return;
  clearTimeout(timer);
  const links = S.groups
    .flatMap((g) => g.links)
    .filter((l) => l.key && href(l.url));
  const match = (k) => ({
    exact: links.find((l) => l.key === k),
    longer: links.some((l) => l.key !== k && l.key.startsWith(k)),
  });
  typed += e.key.toLowerCase();
  let m = match(typed);
  if (!m.exact && !m.longer) {
    typed = e.key.toLowerCase();
    m = match(typed);
  }
  const go = () => {
    reset();
    if (m.exact) location.href = href(m.exact.url);
  };
  if (m.longer) timer = setTimeout(go, m.exact ? 500 : 1500);
  else go();
});

(async () => {
  try {
    S = clean(await store.get());
  } catch {
    S = clean(undefined);
  }
  $("edit").onclick = toggle;
  draw();
  setInterval(tick, 1000);
  // instant shortcuts: reopen the tab so the page, not the address bar, has focus
  if (S.general.instant && ext?.tabs && !location.search) {
    try {
      const tab = await ext.tabs.getCurrent();
      await ext.tabs.create({
        url: ext.runtime.getURL("index.html?focus"),
        index: tab.index,
        windowId: tab.windowId,
        active: true,
        openerTabId: tab.id,
      });
      await ext.tabs.remove(tab.id);
    } catch {
      // reopening failed, keep this tab usable
    }
  }
})();
