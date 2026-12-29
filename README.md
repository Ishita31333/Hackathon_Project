# Dynamic Travel & Event Concierge Mesh

This workspace contains three agentified, browser-run sites:

- `explorelocal` — fictional Goa experiences
- `movesmart` — fictional airport transfers
- `stayscape` — fictional Goa accommodation

Their agents form a local peer mesh. Each agent can hand a request to the other
two agents after the visitor allows the consent card. The partner bridge exposes
only each site's public catalog read.

Run all three servers from the workspace root, in separate terminals:

```powershell
node explorelocal\skills\agentify-website\scripts\serve_site.mjs explorelocal\explorelocal_agentified --port 8080
node movesmart\skills\agentify-website\scripts\serve_site.mjs movesmart\movesmart_agentified --port 8081
node stayscape\skills\agentify-website\scripts\serve_site.mjs stayscape\stayscape_agentified --port 8082
```

Open:

- ExploreLocal: `http://127.0.0.1:8080/`
- MoveSmart: `http://127.0.0.1:8081/`
- StayScape: `http://127.0.0.1:8082/`

The URLs above are local-only. Before production hosting, replace each network
URL and allowed peer origin with HTTPS origins, rebuild all three networks, and
run the partner checker for every pair.

The demos use fictional inventory and prices. They do not provide live
availability, real bookings, payments or real-time inventory.
