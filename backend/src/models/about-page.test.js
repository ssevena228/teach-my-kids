import assert from "node:assert/strict";
import test from "node:test";
import { defaultAboutPage } from "./about-page.model.js";
import { aboutPagePayloadIsComplete, normalizeAboutPagePayload } from "../controllers/about-page.controller.js";

test("default About Us content passes SQL-era validation", () => {
  const page = normalizeAboutPagePayload(defaultAboutPage());
  assert.equal(aboutPagePayloadIsComplete(page), true);
  assert.equal(page.story.paragraphs.length, 2);
});

test("About Us validation limits repeatable sections and internal links", () => {
  const tooMany = defaultAboutPage(); tooMany.values = Array.from({ length: 7 }, (_, index) => ({ icon: "✓", title: `Value ${index}`, description: "Description" }));
  assert.equal(aboutPagePayloadIsComplete(normalizeAboutPagePayload(tooMany)), false);
  const external = defaultAboutPage(); external.cta.buttonLink = "https://example.com";
  assert.equal(aboutPagePayloadIsComplete(normalizeAboutPagePayload(external)), false);
});
