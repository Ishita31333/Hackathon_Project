import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { buildToolTable, dispatchToolCall, runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const NETWORK_NAME = "explore_local_network";
const BASE = "http://localhost:8080";
const CALL_BUDGET = 16000;

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  `${BASE}/`
);

const { registerActions } = await import("../site-actions.js");
const { App } = await import("../app.js");

class AgentifiedSiteTest {
  static async load() {
    const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
    const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
    return {
      config,
      manifest,
      network: new AgentNetwork(config, NETWORK_NAME),
    };
  }

  static scope() {
    return { base: BASE, network: NETWORK_NAME };
  }

  static async registry() {
    const registry = new ActionRegistry();
    await registerActions({
      register: registry.register.bind(registry, AgentifiedSiteTest.scope()),
    });
    return registry;
  }

  static context(loaded, registry, model) {
    return {
      network: loaded.network,
      manifest: loaded.manifest,
      actions: registry,
      baseOrigin: BASE,
      displayOrigin: new URL(BASE).host,
      trace: new TraceBus(),
      isTop: true,
      frontMan: loaded.network.findFrontMan(),
      history: [],
      llm: model,
      confirmWebsiteActions: async () => true,
    };
  }

  static async tool(loaded, ctx, name) {
    const spec = loaded.network.getAgentSpec(loaded.network.findFrontMan());
    const table = await buildToolTable(ctx, spec, [], null);
    return table.toolByName.get(`website_${name}`);
  }

  static async readState(registry) {
    const plan = registry.prepare({
      kind: "action",
      action: AgentifiedSiteTest.ref(registry, "get_explorelocal_state"),
      arguments: {},
    });
    const receipts = await registry.execute(plan, async () => true, "test-read");
    return receipts[0].result;
  }

  static ref(registry, name) {
    for (const entry of registry.catalog(AgentifiedSiteTest.scope())) {
      if (entry.name === name) {
        return entry.ref;
      }
    }
    throw new Error(`Action ${name} is not registered.`);
  }
}

test("network and manifest agree", async () => {
  const loaded = await AgentifiedSiteTest.load();
  assert.deepEqual(validateNetwork(loaded.network).errors, []);
  assert.equal(loaded.network.findFrontMan(), "explore_local_assistant");
  assert.equal(loaded.manifest.networks[0].front_man, "explore_local_assistant");
  assert.deepEqual(
    loaded.manifest.networks[0].sample_queries,
    loaded.config.metadata.sample_queries
  );
  assert.deepEqual(loaded.manifest.allowed_peers, [
    "http://127.0.0.1:8081",
    "http://127.0.0.1:8082",
  ]);
  const front = loaded.network.getAgentSpec(loaded.network.findFrontMan());
  assert.ok(front.tools.includes("http://127.0.0.1:8081/movesmart_agent"));
  assert.ok(front.tools.includes("http://127.0.0.1:8082/stayscape_network"));
  assert.ok(!JSON.stringify(loaded.config).includes("make up a realistic response"));
});

test("all manifest actions are registered and local-only", async () => {
  const loaded = await AgentifiedSiteTest.load();
  const registry = await AgentifiedSiteTest.registry();
  const registered = new Map();
  for (const entry of registry.catalog(AgentifiedSiteTest.scope())) {
    registered.set(entry.name, entry);
  }
  for (const name of loaded.manifest.actions.agentTools) {
    assert.ok(registered.has(name), `${name} is not registered.`);
    assert.equal(registered.get(name).availability, "local-only");
  }
});

test("front agent can run the catalog read within the call budget", async (t) => {
  const loaded = await AgentifiedSiteTest.load();
  const registry = await AgentifiedSiteTest.registry();
  const model = new ScriptedModel([
    { tool: "website_get_explorelocal_state", arguments: {} },
    { text: "Here is the sample catalog." },
  ]);
  const ctx = AgentifiedSiteTest.context(loaded, registry, model);
  const result = await runAgent(ctx, ctx.frontMan, "Which sample experiences are available?", null, []);
  assert.ok(model.toolNames(0).includes("website_get_explorelocal_state"));
  assert.equal(model.toolResults(1)[0].status, "succeeded");
  assert.match(result.text, /catalog/);
  const sent = model.calls[0];
  const prompt = sent.messages[0].content.length;
  const tools = JSON.stringify(sent.tools).length;
  t.diagnostic(`System prompt ${prompt}, tools ${tools}`);
  assert.ok(prompt + tools <= CALL_BUDGET);
});

test("search read returns real matches and leaves page state unchanged", async () => {
  const registry = await AgentifiedSiteTest.registry();
  const before = await AgentifiedSiteTest.readState(registry);
  const plan = registry.prepare({
    kind: "action",
    action: AgentifiedSiteTest.ref(registry, "search_listings"),
    arguments: { query: "Ponda", sort: "default" },
  });
  const receipts = await registry.execute(plan, async () => true, "test-search");
  assert.equal(receipts[0].result.ok, true);
  assert.equal(receipts[0].result.listings.length, 1);
  assert.equal(receipts[0].result.listings[0].name, "Spice Farm Discovery");
  assert.deepEqual(await AgentifiedSiteTest.readState(registry), before);
});

test("reset write clears filters and invalid ids are rejected", async () => {
  const loaded = await AgentifiedSiteTest.load();
  const registry = await AgentifiedSiteTest.registry();
  const ctx = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]));
  App.page.search("Ponda", "low");
  const reset = await AgentifiedSiteTest.tool(loaded, ctx, "reset_filters");
  const receipt = await dispatchToolCall(ctx, reset, {}, null, []);
  assert.equal(receipt.status, "succeeded");
  assert.equal(receipt.result.filters.query, "");
  assert.equal(receipt.result.filters.sort, "default");
  const details = await AgentifiedSiteTest.tool(loaded, ctx, "get_listing_details");
  await assert.rejects(
    dispatchToolCall(ctx, details, { id: "no-such-id" }, null, []),
    /Invalid arguments/
  );
});

test("bridge shares only the public catalog read with the peer callers", async () => {
  const definitions = [];
  const { registerActions } = await import("../bridge/bridge-actions.js");
  await registerActions({ register: definitions.push.bind(definitions) });
  assert.equal(definitions.length, 1);
  assert.equal(definitions[0].name, "get_explorelocal_state");
  assert.equal(definitions[0].effect, "read");
  assert.equal(definitions[0].availability, "bridge");
  assert.deepEqual(definitions[0].callerOrigins, [
    "http://127.0.0.1:8081",
    "http://127.0.0.1:8082",
  ]);
});

test("assistant section is filled in", async () => {
  const page = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(!page.includes("<Site name>"));
  assert.ok(!page.includes("TODO"));
  assert.match(page, /<section id="assistant"/);
  assert.match(page, /<script type="module" src="site\.js"><\/script>/);
});
