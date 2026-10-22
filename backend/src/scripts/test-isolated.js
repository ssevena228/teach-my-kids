import { spawn } from "node:child_process";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { once } from "node:events";
import mysql from "mysql2/promise";

const cwd = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const directory = await mkdtemp(path.join(tmpdir(), "tmk-test-"));
const socket = path.join(directory, "mysql.sock");
const mysqld = process.env.MYSQLD_BINARY || "mysqld";
const env = { ...process.env, DOTENV_CONFIG_PATH: "/dev/null", NODE_ENV: "test", COOKIE_SAME_SITE: "lax", TRUST_PROXY: "false", DB_SSL: "false", DB_SSL_CA: "", DB_SSL_CA_FILE: "", DB_HOST: "", DB_SOCKET: socket, DB_USER: "root", DB_PASSWORD: "", DB_NAME: "teachmykids_test", REDIS_URL: "", SMTP_HOST: "", MAIL_FROM: "", ADMIN_USERNAME: "test-admin", ADMIN_PASSWORD: "TestOnlyPassword123", ADMIN_PASSWORD_HASH: "", GOOGLE_CLIENT_ID: "", GOOGLE_CLIENT_SECRET: "", GOOGLE_REDIRECT_URI: "", GOOGLE_TOKEN_ENCRYPTION_KEY: "" };
const run = (command, args, options = {}) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { cwd, env, stdio: "inherit", ...options });
  child.once("error", reject);
  child.once("exit", (code) => code === 0 ? resolve() : reject(new Error(`${command} exited with ${code}`)));
});
let server;
try {
  const common = ["--no-defaults", `--datadir=${directory}`, ...(process.getuid?.() === 0 ? ["--user=root"] : [])];
  await run(mysqld, [...common, "--initialize-insecure", `--log-error=${directory}/mysql.log`]);
  server = spawn(mysqld, [...common, `--socket=${socket}`, `--pid-file=${directory}/mysql.pid`, `--log-error=${directory}/mysql.log`, "--skip-networking", "--mysqlx=OFF"], { stdio: "ignore" });
  let startError;
  server.on("error", (error) => { startError = error; });
  let connection;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (startError) throw startError;
    try { connection = await mysql.createConnection({ socketPath: socket, user: "root", connectTimeout: 1000 }); break; }
    catch { await new Promise((resolve) => setTimeout(resolve, 200)); }
  }
  if (!connection) throw new Error(`Temporary MySQL failed to start: ${await readFile(path.join(directory, "mysql.log"), "utf8")}`);
  await connection.query("CREATE DATABASE teachmykids_test CHARACTER SET utf8mb4");
  await connection.end();
  await run(process.execPath, ["src/scripts/migrate-database.js"]);
  await run(process.execPath, ["--test", "src/tests/startup-seeding.integration.js"]);
  await run(process.execPath, ["--test", "src/tests/security.integration.js"]);
  await run(process.execPath, ["--test", "src/tests/policy-content.integration.js"]);
  await run(process.execPath, ["--test", "src/tests/teacher-student-workflows.integration.js"]);
  await run(process.execPath, ["--test", "src/tests/financial-management.integration.js"]);
  console.log("Isolated database checks passed. Existing databases were not used.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null && server.pid) {
    const stopped = once(server, "exit");
    const admin = await mysql.createConnection({ socketPath: socket, user: "root", connectTimeout: 3000 });
    await admin.query("SHUTDOWN");
    await admin.end();
    let timer;
    try {
      await Promise.race([stopped, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("Temporary MySQL did not stop; its data was retained for inspection.")), 15000); })]);
    } finally { clearTimeout(timer); }
  }
  await rm(directory, { recursive: true, force: true });
}
