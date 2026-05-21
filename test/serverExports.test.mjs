import test from "node:test";
import assert from "node:assert/strict";
import { createHelixCanvasApp, startHelixCanvasServer } from "../server/index.mjs";
import { getAiConfig } from "../server/aiService.mjs";

test("server module exports a configurable express app factory", () => {
  const app = createHelixCanvasApp();

  assert.equal(typeof createHelixCanvasApp, "function");
  assert.equal(typeof startHelixCanvasServer, "function");
  assert.equal(typeof app.use, "function");
  assert.equal(typeof app.listen, "function");
});

test("AI config supports bring-your-own session API keys", () => {
  const config = getAiConfig({ apiKey: "sk-test-session-key" });

  assert.equal(config.configured, true);
  assert.equal(config.acceptsUserApiKey, true);
  assert.equal(config.imageModel, "gpt-image-2");
});
