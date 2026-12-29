import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  static CALLERS = [
    "http://127.0.0.1:8081",
    "http://127.0.0.1:8082",
  ];

  static PAGE = new URL("../index.html", import.meta.url).href;
  static DATA = new URL("../data.json", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_explorelocal_state",
      description: "Read the public sample Goa catalog and the page facts that are visible to every visitor. Changes nothing.",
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
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const [dataResponse, pageResponse] = await Promise.all([
      fetch(BridgeActions.DATA),
      fetch(BridgeActions.PAGE),
    ]);
    if (!dataResponse.ok) {
      throw new Error(`The site's data answered ${dataResponse.status}.`);
    }
    if (!pageResponse.ok) {
      throw new Error(`The site's page answered ${pageResponse.status}.`);
    }
    const rows = await dataResponse.json();
    const page = new DOMParser().parseFromString(trustedHtml(await pageResponse.text()), "text/html");
    const base = page.createElement("base");
    base.href = BridgeActions.PAGE;
    page.head.prepend(base);
    return {
      catalog: rows.map(([name, location, duration, price, features], index) => ({
        id: `listing-${index + 1}`,
        name,
        location,
        duration,
        price,
        features,
      })),
      pageFacts: {
        inventoryNote: page.querySelector("#inventory-note")?.textContent.trim() || "",
        footerNote: page.querySelector("#footer-note")?.textContent.trim() || "",
        partnerLinks: {
          movesmart: "../../movesmart/movesmart_agentified/",
          stayscape: "../../stayscape/stayscape_agentified/",
        },
      },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
