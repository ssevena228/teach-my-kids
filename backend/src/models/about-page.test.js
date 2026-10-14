import assert from "node:assert/strict";
import test from "node:test";
import { AboutPage, defaultAboutPage } from "./about-page.model.js";

test("default About Us content passes the page schema", async () => {
  const page = new AboutPage(defaultAboutPage());
  await page.validate();
  assert.equal(page.key, "about");
  assert.equal(page.isPublished, true);
  assert.equal(page.story.paragraphs.length, 2);
});

test("About Us content limits repeatable sections and internal links", async () => {
  const tooManyValues = defaultAboutPage();
  tooManyValues.values = Array.from({ length: 7 }, (_, index) => ({ icon: "✓", title: `Value ${index}`, description: "Description" }));
  await assert.rejects(new AboutPage(tooManyValues).validate(), /maximum of 6 values/i);

  const externalLink = defaultAboutPage();
  externalLink.cta.buttonLink = "https://example.com";
  await assert.rejects(new AboutPage(externalLink).validate(), /internal path/i);
});
