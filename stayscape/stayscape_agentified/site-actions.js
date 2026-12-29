import { App } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getStateAction());
    actions.register(SiteActions.applyFiltersAction());
    actions.register(SiteActions.getListingDetailsAction());
  }

  static getStateAction() {
    return {
      name: "get_stayscape_state",
      description:
        "Read the current fictional StayScape Goa catalog, the current search and sort values, the visible listing ids, and page facts. Call it before answering about listings and again whenever the visitor may have changed the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.getState,
    };
  }

  static getState() {
    return App.page.getState();
  }

  static applyFiltersAction() {
    return {
      name: "apply_filters",
      description:
        "Apply a search and sort to the visible sample listings on the page. Call only when the visitor asks to change the page. Returns the updated state, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            maxLength: 80,
            description: "Search text from the visitor, or omit it to keep the current search.",
          },
          sort: {
            type: "string",
            enum: ["default", "low", "high"],
            description:
              "default keeps catalog order; low sorts price low to high; high sorts price high to low.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.applyFilters,
    };
  }

  static applyFilters(args) {
    return App.page.applyFilters(args);
  }

  static getListingDetailsAction() {
    return {
      name: "get_listing_details",
      description:
        "Read the full details of one fictional sample listing by id. Call it when the visitor asks for a listing's room, price or amenities. The id must come from get_stayscape_state.",
      effect: "read",
      inputSchema: {
        type: "object",
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "A listing id from website_get_stayscape_state.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.getListingDetails,
    };
  }

  static getListingDetails(args) {
    return App.page.getListingDetails(args.id);
  }
}

export const registerActions = SiteActions.registerActions;
