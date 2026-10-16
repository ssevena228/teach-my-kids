import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("a slow settings read cannot replace a successful save", async () => {
  let finishRead;
  globalThis.__settingsTestApi = {
    get: () => new Promise((resolve) => { finishRead = resolve; }),
    put: async () => ({ data: { settings: { brandName: "Saved brand" } } }),
  };
  try {
    const source = (await readFile(new URL("./api.js", import.meta.url), "utf8"))
      .replace('import { api } from "../../services/api.js";', "const api = globalThis.__settingsTestApi;");
    const settings = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
    const pending = settings.getSiteSettings();
    await settings.updateSiteSettings({ brandName: "Saved brand" });
    finishRead({ data: { settings: { brandName: "Stale brand" } } });
    assert.equal((await pending).data.settings.brandName, "Saved brand");
    assert.equal((await settings.getSiteSettings()).data.settings.brandName, "Saved brand");
  } finally { delete globalThis.__settingsTestApi; }
});
