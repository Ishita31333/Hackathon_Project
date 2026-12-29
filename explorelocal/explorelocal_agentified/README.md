# ExploreLocal agentified

This is the agentified copy of the ExploreLocal static website. The assistant reads the real sample catalog and page facts, searches listings, reads listing details and resets the page filters.

## Run

From this folder:

```powershell
npm.cmd install
npm.cmd run dev
```

For the agentification server, run from the workspace root:

```powershell
node explorelocal\skills\agentify-website\scripts\serve_site.mjs explorelocal\explorelocal_agentified --port 8080
```

Open `http://127.0.0.1:8080/`. The assistant sends the visitor's messages and the page data it reads to the LLM provider selected in AI model settings.

## Files

The copy adds `site.js`, `site-actions.js`, `explore_local_network.hocon`, `agent-manifest.json`, `links.json`, `runtime/`, `bridge/`, `tests/`, and the generated network/discovery files. `app.js` now exports the page object and uses the same methods for the page and the agent.

## Network

The network URL is `http://127.0.0.1:8080/explore_local_network` on the local server. It has one front agent, `explore_local_assistant`, with:

- `website_get_explorelocal_state`
- `website_search_listings`
- `website_get_listing_details`
- `website_reset_filters`

Other agent sites can run the network and receive only the public `get_explorelocal_state` read shared by `bridge/bridge-actions.js`. They do not receive the page-local search, details or reset actions.

The assistant cannot make live bookings, check real availability, arrange transport or accommodation, charge payments, track an order, cancel a booking or provide live inventory.

## Partner agents

The front agent can hand requests to MoveSmart on port 8081 and StayScape on port
8082. Each call requires the visitor to allow its consent card. The partner
agents receive only the public bridge read for that site's catalog.

Run the three servers together from the workspace root:

```powershell
node explorelocal\skills\agentify-website\scripts\serve_site.mjs explorelocal\explorelocal_agentified --port 8080
node movesmart\skills\agentify-website\scripts\serve_site.mjs movesmart\movesmart_agentified --port 8081
node stayscape\skills\agentify-website\scripts\serve_site.mjs stayscape\stayscape_agentified --port 8082
```

## Test

From this folder:

```powershell
node ..\explorelocal\skills\agentify-website\scripts\build_network.mjs explore_local_network.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
```

The test suite uses the real runtime and page code with a scripted model; it does not call an LLM provider.

## Key handling

On `localhost` or `127.0.0.1`, the runtime saves setups and keys in a browser cookie for 180 days. Use a key with a low spending limit. Afterwards, select Delete setup in AI model settings and close the tab.
