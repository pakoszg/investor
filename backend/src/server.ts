import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { config as loadDotenv } from "dotenv";

import { createApp } from "./api/createApp.js";
import { createDependencies } from "./api/createDependencies.js";

const dotenvCandidates = [
  resolve(process.cwd(), ".env"),
  resolve(process.cwd(), "../.env")
];

for (const path of dotenvCandidates) {
  if (existsSync(path)) {
    loadDotenv({ path, override: false });
  }
}

const dependencies = createDependencies();
const app = createApp(dependencies);

app.listen(dependencies.port, () => {
  // eslint-disable-next-line no-console
  console.log(`Backend listening on http://localhost:${dependencies.port}`);
});
