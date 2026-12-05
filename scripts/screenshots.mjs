// Снимает все состояния экранов KeyIn в docs/screens.
// Запуск: npm run dev (в отдельном окне), затем `node scripts/screenshots.mjs`.
// Использует установленный Edge/Chrome, без Playwright и новых зависимостей.
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const EDGE =
  process.env.BROWSER_PATH ??
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const OUT_DIR = resolve("docs/screens");
const PORT = Number(process.env.CDP_PORT ?? 9333);
const PROFILE = join(tmpdir(), `keyin-screens-${process.pid}`);

const SCREENS = {
  home: {
    loading: "/?state=loading",
    empty: "/?state=empty",
    error: "/?state=error",
    success: "/",
  },
  account: {
    loading: "/account?state=loading",
    empty: "/account?state=empty",
    error: "/account?state=error",
    success: "/account",
  },
  pay: {
    form: "/account/pay",
    loading: "/account/pay?state=loading",
    error: "/account/pay?state=error",
    success: "/account/pay?state=success",
  },
  booking: {
    loading: "/booking?state=loading",
    empty: "/booking?state=empty",
    error: "/booking?state=error",
    success: "/booking",
  },
};

const shots = [];
// 375 px — каждый экран во всех состояниях.
for (const [screen, states] of Object.entries(SCREENS)) {
  for (const state of Object.keys(states)) {
    shots.push({ screen, state, width: 375 });
  }
}
// 768 и 1440 px — главная во всех состояниях, остальные в успехе.
for (const width of [768, 1440]) {
  for (const state of Object.keys(SCREENS.home)) {
    shots.push({ screen: "home", state, width });
  }
  for (const screen of ["account", "pay", "booking"]) {
    shots.push({ screen, state: "success", width });
  }
}

const edge = spawn(EDGE, [
  "--headless=new",
  "--disable-gpu",
  "--hide-scrollbars",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--no-first-run",
  "--no-default-browser-check",
  "about:blank",
]);

let nextId = 1;
const pending = new Map();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function waitForDevtools() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) return;
    } catch {
      // браузер ещё поднимается
    }
    await sleep(150);
  }
  throw new Error("Edge не открыл devtools");
}

function send(socket, method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolvePromise, reject) => {
    pending.set(id, { resolve: resolvePromise, reject });
  });
}

async function evaluate(socket, expression) {
  const result = await send(socket, "Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text ?? "ошибка evaluate");
  }
  return result.result.value;
}

async function waitForLoad(socket) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const ready = await evaluate(socket, "document.readyState");
    if (ready === "complete") return;
    await sleep(100);
  }
  throw new Error("страница не догрузилась");
}

await mkdir(OUT_DIR, { recursive: true });
await waitForDevtools();

const target = await (
  await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })
).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((done) =>
  socket.addEventListener("open", done, { once: true }),
);
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const { resolve: resolvePromise, reject } = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(new Error(JSON.stringify(message.error)));
  else resolvePromise(message.result);
});

await send(socket, "Page.enable");
await send(socket, "Runtime.enable");

const problems = [];
let saved = 0;

try {
  for (const shot of shots) {
    const url = `${BASE}${SCREENS[shot.screen][shot.state]}`;
    await send(socket, "Emulation.setDeviceMetricsOverride", {
      width: shot.width,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send(socket, "Page.navigate", { url });
    await waitForLoad(socket);
    await sleep(250);

    const layout = await evaluate(
      socket,
      `(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        height: Math.ceil(document.documentElement.getBoundingClientRect().height),
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      }))()`,
    );
    if (layout.overflow > 1) {
      problems.push(
        `${shot.screen}-${shot.state}-${shot.width}: горизонтальный скролл ${layout.overflow}px`,
      );
    }

    const height = Math.max(layout.height, 320);
    const screenshot = await send(socket, "Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: shot.width, height, scale: 1 },
    });
    const file = resolve(
      OUT_DIR,
      `${shot.screen}-${shot.state}-${shot.width}.png`,
    );
    await writeFile(file, Buffer.from(screenshot.data, "base64"));
    saved += 1;
    console.log(`ok ${shot.screen}-${shot.state}-${shot.width}.png`);
  }
} finally {
  socket.close();
  edge.kill();
  await new Promise((done) => {
    if (edge.exitCode !== null) return done();
    edge.once("exit", done);
    setTimeout(done, 3000);
  });
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      await rm(PROFILE, { recursive: true, force: true });
      break;
    } catch {
      await sleep(300);
    }
  }
}

console.log(`\nСохранено файлов: ${saved} в ${OUT_DIR}`);
if (problems.length > 0) {
  console.log("Проблемы адаптива:");
  for (const problem of problems) console.log(`- ${problem}`);
  process.exitCode = 1;
} else {
  console.log("Горизонтального скролла нет ни на одной ширине.");
}
