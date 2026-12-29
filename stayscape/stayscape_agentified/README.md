# StayScape

This is the agentified copy of StayScape. It uses the real page's fictional Goa
catalog and page functions for the assistant's tools.

Run from this folder:

```sh
npm.cmd install
npm.cmd run dev
```

For the agentified browser bundle, serve it with the skill's server from the
workspace root:

```sh
node stayscape\skills\agentify-website\scripts\serve_site.mjs stayscape\stayscape_agentified --port 8082
```

The assistant sends your messages and the page data it reads to the LLM provider
you choose in AI model settings. It has no live availability or booking integration.
After trying a key, delete the saved setup under Advanced settings and close the tab.

The network is `stayscape_network` and is published at
`/agent-manifest.json` as `stayscape_network`. Other agent websites can call it,
and the bridge shares the public `get_stayscape_state` catalog read.

## Partner agents

StayScape can ask ExploreLocal on port 8080 and MoveSmart on port 8081. Run all
three agentified servers in separate terminals from the workspace root:

```powershell
node explorelocal\skills\agentify-website\scripts\serve_site.mjs explorelocal\explorelocal_agentified --port 8080
node movesmart\skills\agentify-website\scripts\serve_site.mjs movesmart\movesmart_agentified --port 8081
node stayscape\skills\agentify-website\scripts\serve_site.mjs stayscape\stayscape_agentified --port 8082
```