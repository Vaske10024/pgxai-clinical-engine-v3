import { spawnSync } from "node:child_process";

const passthroughArgs = process.argv.slice(2);
function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("npm", ["run", "sync:clinpgx", "--", ...passthroughArgs]);
run("npm", ["run", "build:clinpgx-rules"]);
run("npm", ["run", "validate:all"]);
