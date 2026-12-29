import { App } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getStateAction());
    actions.register(SiteActions.searchListingsAction());
    actions.register(SiteActions.getListingDetailsAction());
    actions.register(SiteActions.resetFiltersAction());
  }

  static getStateAction() {
    return {
      name: "get_explorelocal_state",
      description: "Read the actual sample Goa catalog, the current search and sort, the visible listings, and page facts. Call it before answering about the catalog or the page's current filters.",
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

  static searchListingsAction() {
    return {
      name: "search_listings",
      description: "Search the actual sample catalog by name, location, duration or feature and apply the requested sort. Returns matching listing objects. Call it for a location or preference question, and do not call it for a live availability check.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            maxLength: 100,
            description: "The visitor's search text, or an empty string for all listings.",
          },
          sort: {
            type: "string",
            enum: ["default", "low", "high"],
            description: "default keeps recommended order; low and high sort by price.",
          },
        },
        additionalProperties: false,
      },
      execute: SiteActions.searchListings,
    };
  }

  static searchListings(args) {
    return App.page.searchListings(args.query || "", args.sort || "default");
  }

  static getListingDetailsAction() {
    return {
      name: "get_listing_details",
      description: "Read the actual details for one sample listing, including its location, duration, features and fictional price. Call it when the visitor asks for a specific listing.",
      effect: "read",
      inputSchema: {
        type: "object",
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "A listing id from website_get_explorelocal_state or website_search_listings.",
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

  static resetFiltersAction() {
    return {
      name: "reset_filters",
      description: "Reset the visible search and sort controls to all sample listings. Call it only when the visitor asks to reset or clear the filters.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.resetFilters,
    };
  }

  static resetFilters() {
    return App.page.resetFilters();
  }
}

export const registerActions = SiteActions.registerActions;
