import "dotenv/config";
import readline from "node:readline";
import { connectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { resetAdminPassword } from "../models/admin.model.js";

const askHidden = (question) => new Promise((resolve) => {
  const input = process.stdin;
  let value = "";
  process.stdout.write(question);
  readline.emitKeypressEvents(input);
  if (input.isTTY) input.setRawMode(true);
  input.resume();

  const onKeypress = (character, key) => {
    if (key?.name === "return" || key?.name === "enter") {
      if (input.isTTY) input.setRawMode(false);
      input.pause();
      input.removeListener("keypress", onKeypress);
      process.stdout.write("\n");
      resolve(value);
      return;
    }
    if (key?.name === "backspace") {
      value = value.slice(0, -1);
      return;
    }
    if (key?.ctrl && key.name === "c") process.exit(130);
    if (character) value += character;
  };

  input.on("keypress", onKeypress);
});

const run = async () => {
  if (["--help", "-h"].includes(process.argv[2])) {
    console.log("Usage: npm run reset-admin-password -- [admin-username]");
    return;
  }
  const username = process.argv[2] || env.adminUsername;
  const password = await askHidden(`New password for ${username} (minimum 8 characters): `);
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");

  const connected = await connectDB();
  if (!connected) throw new Error("Database connection failed.");
  const updated = await resetAdminPassword(username, password);
  if (!updated) throw new Error(`Admin user '${username}' was not found.`);
  console.log(`Password reset successfully for ${username}.`);
  process.exitCode = 0;
};

run().catch((error) => {
  console.error(`Password reset failed: ${error.message}`);
  process.exitCode = 1;
});
