class BridgeActions {
  static CALLERS = [
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8081",
  ];

  static DATA = new URL("../data.json", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_stayscape_state",
      description:
        "Read the public fictional StayScape Goa catalog and page facts. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  static async readState() {
    const response = await fetch(BridgeActions.DATA);
    if (!response.ok) {
      throw new Error(`The site's data answered ${response.status}.`);
    }
    const rows = await response.json();
    const money = (amount) => `₹${amount.toLocaleString("en-IN")}`;
    const inventory = rows.map(([name, location, room, priceNightly, features], index) => ({
      id: ["palm-pine", "cove-house", "casa-solara", "monsoon-manor"][index],
      name,
      location,
      room,
      priceNightly,
      features,
      priceLabel: `${money(priceNightly)} /night`,
    }));
    return {
      inventory,
      filters: { query: "", sort: "default" },
      visibleIds: inventory.map((listing) => listing.id),
      pageFacts: {
        inventory: "Fictional demo listings",
        currency: "INR",
        bookingAvailable: false,
        liveAvailabilityAvailable: false,
        partnerLinks: {
          explorelocal: "../../explorelocal/explorelocal_agentified/",
          movesmart: "../../movesmart/movesmart_agentified/",
        },
      },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
