import { existsSync, readFileSync } from "node:fs";

// Eval-прогон идёт локально и читает те же .env-файлы, что Playwright.
// В CI этот набор не запускается: scripts.test:evals не входит в npm test.
export function loadLocalEnv(): void {
  for (const file of [".env.local", ".env.e2e"]) {
    if (!existsSync(file)) continue;

    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
      if (!match || process.env[match[1]]) continue;

      let value = match[2].trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  }
}
