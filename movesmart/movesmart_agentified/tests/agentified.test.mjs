import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork, validateNetwork } from "../runtime/kernel.js";
import { StubDocument } from "./stub_document.mjs";

const BASE = "http://localhost:8080";
const NETWORK_NAME = "movesmart_agent";
const SCOPE = { base: BASE, network: NETWORK_NAME };

globalThis.document = StubDocument.fromHtml(
  await readFile(new URL("../index.html", import.meta.url), "utf8"),
  `${BASE}/`,
);

const { App } = await import("../app.js");
const { registerActions } = await import("../site-actions.js");

async function registry() {
  const actions = new ActionRegistry();
  await registerActions({
    register: actions.register.bind(actions, SCOPE),
  });
  return actions;
}

async function approve() {
  return true;
}

test("the page exposes the real four-item fictional catalog", () => {
  const state = App.page.getState();
  assert.equal(state.catalog.length, 4);
  assert.deepEqual(
    state.catalog.map((item) => item.id),
    [
      "shared-airport-shuttle",
      "private-airport-transfer",
      "airport-express-van",
      "premium-suv-transfer",
    ],
  );
  assert.equal(state.catalog[0].priceInr, 3000);
  assert.equal(state.visibleListings.length, 4);
});

test("filter, sort, reset, and listing details use the page's own operations", () => {
  App.page.resetFilters();
  const filtered = App.page.filterListings("Shared Airport", "default");
  assert.equal(filtered.ok, true);
  assert.deepEqual(filtered.state.visibleListings.map((item) => item.id), [
    "shared-airport-shuttle",
  ]);

  const sorted = App.page.filterListings("GOX", "high");
  assert.deepEqual(sorted.state.visibleListings.map((item) => item.id), [
    "private-airport-transfer",
    "premium-suv-transfer",
    "shared-airport-shuttle",
  ]);

  const reset = App.page.resetFilters();
  assert.equal(reset.state.filters.query, "");
  assert.equal(reset.state.filters.sort, "default");
  assert.equal(reset.state.visibleListings.length, 4);

  const details = App.page.getListingDetails("airport-express-van");
  assert.equal(details.ok, true);
  assert.equal(details.listing.priceInr, 1800);
  assert.equal(App.page.getListingDetails("missing").ok, false);
});

test("the manifest actions are registered and the network validates", async () => {
  const manifest = JSON.parse(
    await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"),
  );
  const config = JSON.parse(
    await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"),
  );
  const network = new AgentNetwork(config, NETWORK_NAME);
  assert.deepEqual(validateNetwork(network).errors, []);

  const actions = await registry();
  const registered = actions.catalog(SCOPE).map((entry) => entry.name);
  assert.deepEqual(new Set(registered), new Set(manifest.actions.agentTools));
  for (const entry of actions.catalog(SCOPE)) {
    assert.equal(entry.availability, "local-only");
    assert.ok(!JSON.stringify([entry.description, entry.inputSchema]).includes("TODO"));
  }

  const front = network.getAgentSpec(network.findFrontMan());
  assert.deepEqual(new Set(front.tools), new Set(
    [
      ...manifest.actions.agentTools.map((name) => `website_${name}`),
      "http://127.0.0.1:8080/explore_local_network",
      "http://127.0.0.1:8082/stayscape_network",
    ],
  ));
  assert.deepEqual(manifest.allowed_peers, [
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8082",
  ]);
  assert.equal(config.metadata.sample_queries.length, manifest.networks[0].sample_queries.length);
  assert.deepEqual(config.metadata.sample_queries, manifest.networks[0].sample_queries);
});

test("website tools run through the action registry", async () => {
  const actions = await registry();
  const statePlan = actions.prepare({
    kind: "action",
    action: actions.catalog(SCOPE).find((entry) => entry.name === "get_site_state").ref,
    arguments: {},
  });
  const stateReceipts = await actions.execute(statePlan, approve, "test-state");
  assert.equal(stateReceipts[0].status, "succeeded");
  assert.equal(stateReceipts[0].result.catalog.length, 4);

  const filterPlan = actions.prepare({
    kind: "action",
    action: actions.catalog(SCOPE).find((entry) => entry.name === "filter_listings").ref,
    arguments: { query: "GOI", sort: "low" },
  });
  const filterReceipts = await actions.execute(filterPlan, approve, "test-filter");
  assert.equal(filterReceipts[0].status, "succeeded");
  assert.equal(filterReceipts[0].result.ok, true);
  assert.deepEqual(filterReceipts[0].result.state.visibleListings.map((item) => item.id), [
    "airport-express-van",
  ]);
});

test("the bridge shares only the public read with the peer origins", async () => {
  const definitions = [];
  const { registerActions: registerBridgeActions } = await import("../bridge/bridge-actions.js");
  await registerBridgeActions({
    register: definitions.push.bind(definitions),
  });
  assert.equal(definitions.length, 1);
  assert.equal(definitions[0].name, "get_site_state");
  assert.equal(definitions[0].effect, "read");
  assert.equal(definitions[0].availability, "bridge");
  assert.deepEqual(definitions[0].callerOrigins, [
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8082",
  ]);
  assert.equal(definitions[0].execute().catalog.length, 4);
});
