# MoveSmart agentified

This folder is a copy of the MoveSmart demo with an embedded, browser-run Neuro SAN
assistant. The assistant reads the page's real fictional listing data and can filter,
sort, reset, and describe the sample options. It does not make live bookings or claim
real availability.

## Run

From the workspace root:

```shell
node movesmart/skills/agentify-website/scripts/serve_site.mjs movesmart/movesmart_agentified --port 8081
```

Open `http://127.0.0.1:8081/`, expand **AI model settings**, and add a key for a CORS-
enabled provider. The runtime uses hosted Otari by default. The assistant sends your
messages and listing data it reads to the provider you select.

For a local key, delete the saved setup under **Advanced settings** and close the tab
after trying it.

## Files

- `app.js` and `data.js`: the page object and shared sample listing data
- `site-actions.js`: the page operations exposed as `website_*` tools
- `movesmart_agent.hocon`: the network source
- `movesmart_agent.network.json`: generated network file
- `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/`: discovery files
- `bridge/`: the public read bridge for other agent sites
- `runtime/`: the copied browser runtime
- `tests/`: Node tests

The network URL for this local server is
`http://127.0.0.1:8081/movesmart_agent`. Other agent sites receive only the public
`get_site_state` read through the bridge; they do not receive the page's local write
actions.

## Partner agents

MoveSmart can ask ExploreLocal on port 8080 and StayScape on port 8082. Run all
three agentified servers in separate terminals from the workspace root:

```powershell
node explorelocal\skills\agentify-website\scripts\serve_site.mjs explorelocal\explorelocal_agentified --port 8080
node movesmart\skills\agentify-website\scripts\serve_site.mjs movesmart\movesmart_agentified --port 8081
node stayscape\skills\agentify-website\scripts\serve_site.mjs stayscape\stayscape_agentified --port 8082
```
