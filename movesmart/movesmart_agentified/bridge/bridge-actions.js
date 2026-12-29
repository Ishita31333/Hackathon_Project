import { ITEMS } from "../data.js";

class BridgeActions {
  static CALLERS = [
    "http://127.0.0.1:8080",
    "http://127.0.0.1:8082",
  ];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read the public fictional MoveSmart catalog shown on the page. Changes nothing. Call it before answering about sample listing names, routes, durations, features, or prices.",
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

  static readState() {
    return {
      catalog: ITEMS.map((item) => ({ ...item })),
      partnerLinks: {
        explorelocal: "../../explorelocal/explorelocal_agentified/",
        stayscape: "../../stayscape/stayscape_agentified/",
      },
    };
  }
}

export const registerActions = BridgeActions.registerActions;
