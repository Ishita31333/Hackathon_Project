import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const NETWORK_NAME = "stayscape_network";
const BASE = "http://localhost:8080";
const CALL_BUDGET = 16000;

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  `${BASE}/`
);

const { App, StayScapePage } = await import("../app.js");
App.page = new StayScapePage(document);
const { registerActions } = await import("../site-actions.js");
const { AssistantMount } = await import("../site.js");

async function load() {
  const config = JSON.parse(
    await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8")
  );
  const manifest = JSON.parse(
    await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8")
  );
  return {
    config,
    manifest,
    network: new AgentNetwork(config, NETWORK_NAME),
  };
}

async function registry() {
  const result = new ActionRegistry();
  await registerActions({
    register: result.register.bind(result, { base: BASE, network: NETWORK_NAME }),
  });
  return result;
}

function context(loaded, actions, model) {
  return {
    network: loaded.network,
    manifest: loaded.manifest,
    actions,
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

test("network and manifest are grounded and match", async () => {
  const loaded = await load();
  assert.deepEqual(validateNetwork(loaded.network).errors, []);
  assert.equal(loaded.network.findFrontMan(), "stayscape_assistant");
  assert.equal(loaded.manifest.networks[0].front_man, "stayscape_assistant");
  assert.deepEqual(
    loaded.manifest.networks[0].sample_queries,
    loaded.config.metadata.sample_queries
  );
  assert.equal(loaded.config.metadata.sample_queries.length, 5);
  assert.ok(!JSON.stringify(loaded.config).includes("demo_mode"));
  assert.ok(!JSON.stringify(loaded.config).includes("make up a realistic response"));
  const front = loaded.network.getAgentSpec(loaded.network.findFrontMan());
  assert.ok(front.instructions.includes("live availability"));
  assert.ok(front.instructions.includes("real bookings"));
  assert.ok(front.instructions.includes("website_get_stayscape_state"));
  assert.ok(front.tools.includes("http://127.0.0.1:8080/explore_local_network"));
  assert.ok(front.tools.includes("http://127.0.0.1:8081/movesmart_agent"));
  assert.deepEqual(loaded.manifest.allowed_peers, [
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8081",
  ]);
  assert.deepEqual(AssistantMount.DIALOGS, {});
});

test("the bridge shares the stay catalog only with the two peer origins", async () => {
  const { registerActions } = await import("../bridge/bridge-actions.js");
  const definitions = [];
  await registerActions({
    register: definitions.push.bind(definitions),
  });
  assert.equal(definitions.length, 1);
  assert.equal(definitions[0].name, "get_stayscape_state");
  assert.equal(definitions[0].availability, "bridge");
  assert.deepEqual(definitions[0].callerOrigins, [
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8081",
  ]);
});

test("manifest actions are registered with local-only availability", async () => {
  const loaded = await load();
  const actions = await registry();
  const registered = new Map(
    actions.catalog({ base: BASE, network: NETWORK_NAME }).map((entry) => [entry.name, entry])
  );
  assert.deepEqual(
    loaded.manifest.actions.agentTools,
    ["get_stayscape_state", "apply_filters", "get_listing_details"]
  );
  for (const name of loaded.manifest.actions.agentTools) {
    assert.ok(registered.has(name), `${name} is not registered`);
    assert.equal(registered.get(name).availability, "local-only");
  }
  assert.equal(registered.get("apply_filters").effect, "write");
  assert.equal(registered.get("get_stayscape_state").effect, "read");
  assert.equal(registered.get("get_listing_details").effect, "read");
});

test("read action runs through the front agent as a website tool", async (t) => {
  const loaded = await load();
  const actions = await registry();
  const model = new ScriptedModel([
    { tool: "website_get_stayscape_state", arguments: {} },
    { text: "Here is the fictional catalog." },
  ]);
  const ctx = context(loaded, actions, model);
  const result = await runAgent(
    ctx,
    ctx.frontMan,
    "Which sample listings are available?",
    null,
    []
  );
  assert.ok(model.toolNames(0).includes("website_get_stayscape_state"));
  assert.equal(model.toolResults(1)[0].status, "succeeded");
  assert.match(result.text, /catalog/);
  const prompt = model.calls[0].messages[0].content.length;
  const tools = JSON.stringify(model.calls[0].tools).length;
  t.diagnostic(
    `Model call sends ${prompt} characters of system prompt and ${tools} of tool definitions.`
  );
  assert.ok(prompt + tools <= CALL_BUDGET);
});

test("page filters and details use the real page functions", () => {
  const page = new StayScapePage(document);
  const before = document.snapshot();
  const state = page.getState();
  assert.equal(state.inventory.length, 4);
  assert.equal(state.pageFacts.bookingAvailable, false);
  assert.deepEqual(document.snapshot(), before);

  const filtered = page.applyFilters({ query: "Anjuna", sort: "default" });
  assert.equal(filtered.ok, true);
  assert.deepEqual(filtered.state.visibleIds, ["casa-solara"]);
  assert.equal(filtered.state.filters.query, "Anjuna");

  const details = page.getListingDetails("palm-pine");
  assert.equal(details.ok, true);
  assert.equal(details.listing.name, "Palm & Pine Boutique");
  assert.equal(details.listing.priceLabel, "₹6,500 /night");

  const refused = page.applyFilters({ query: "Anjuna", sort: "not-a-sort" });
  assert.equal(refused.ok, false);
  assert.deepEqual(page.getState().visibleIds, ["casa-solara"]);
});

test("page handlers call the same filter methods", () => {
  App.initialize(document);
  const search = document.getElementById("search");
  const sort = document.getElementById("sort");
  const reset = document.getElementById("reset");

  sort.value = "default";
  search.value = "Panaji";
  search.oninput();
  assert.deepEqual(App.page.getState().visibleIds, ["monsoon-manor"]);

  sort.value = "high";
  sort.onchange();
  assert.equal(App.page.getState().filters.sort, "high");

  reset.onclick();
  assert.deepEqual(App.page.getState().visibleIds, [
    "palm-pine",
    "cove-house",
    "casa-solara",
    "monsoon-manor",
  ]);
});
