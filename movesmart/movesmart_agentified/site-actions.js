import { App } from "./app.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.filterListingsAction());
    actions.register(SiteActions.resetFiltersAction());
    actions.register(SiteActions.getListingDetailsAction());
  }

  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read the actual fictional MoveSmart catalog, the current search and sort values, the visible listings, and the page version. Call it before answering about listing facts or the current page, and call it again in each turn that needs current state.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static filterListingsAction() {
    return {
      name: "filter_listings",
      description: "Call only when the visitor asks to search or sort the visible sample listings. Use a search text from the visitor and one of the listed sort values. Returns the updated page state or ok false with the site's reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query", "sort"],
        properties: {
          query: {
            type: "string",
            maxLength: 120,
            description: "The visitor's search text, or an empty string for no text filter.",
          },
          sort: {
            type: "string",
            enum: ["default", "low", "high"],
            description: "default keeps the catalog order, low sorts by price ascending, and high sorts by price descending.",
          },
        },
      },
      execute: SiteActions.filterListings,
    };
  }

  static filterListings(args) {
    return App.page.filterListings(args.query, args.sort);
  }

  static resetFiltersAction() {
    return {
      name: "reset_filters",
      description: "Call only when the visitor asks to clear the search and restore the recommended listing order. Returns the updated page state.",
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

  static getListingDetailsAction() {
    return {
      name: "get_listing_details",
      description: "Read the full details of one real sample listing. Call it when the visitor asks for details after choosing an id from website_get_site_state. Changes nothing.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "A listing id from website_get_site_state.",
          },
        },
      },
      execute: SiteActions.getListingDetails,
    };
  }

  static getListingDetails(args) {
    return App.page.getListingDetails(args.id);
  }
}

export const registerActions = SiteActions.registerActions;
