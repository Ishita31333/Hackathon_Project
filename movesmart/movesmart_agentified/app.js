import { ITEMS } from "./data.js";

const money = (amount) => `₹${amount.toLocaleString("en-IN")}`;

export class MoveSmartPage {
  constructor(doc = document) {
    this.doc = doc;
    this.query = "";
    this.sort = "default";
    this.version = 0;
  }

  start() {
    this.bind();
    this.render();
  }

  bind() {
    this.doc.getElementById("search").oninput = () => {
      this.filterListings(this.doc.getElementById("search").value, this.sort);
    };
    this.doc.getElementById("sort").onchange = () => {
      this.filterListings(this.query, this.doc.getElementById("sort").value);
    };
    this.doc.getElementById("reset").onclick = () => this.resetFilters();
    this.doc.getElementById("cards").onclick = (event) => {
      const button = event.target.closest("[data-id]");
      if (button) {
        const listing = this.getListingDetails(button.dataset.id);
        if (listing.ok) {
          const item = listing.listing;
          alert(`${item.name}\n${item.route}\n${item.duration}\nPrice: ${money(item.priceInr)} /trip\n${item.features}\nFictional demo listing.`);
        }
      }
    };
    this.doc.getElementById("open").onclick = () => {
      this.doc.getElementById("assistant").scrollIntoView({ behavior: "smooth" });
    };
  }

  getState() {
    return {
      catalog: ITEMS.map((item) => ({ ...item })),
      filters: { query: this.query, sort: this.sort },
      visibleListings: this.visibleItems().map((item) => ({ ...item })),
      version: this.version,
      partnerLinks: {
        explorelocal: "../../explorelocal/explorelocal_agentified/",
        stayscape: "../../stayscape/stayscape_agentified/",
      },
    };
  }

  catalogIds() {
    return ITEMS.map((item) => item.id);
  }

  filterListings(query, sort) {
    if (typeof query !== "string" || query.length > 120) {
      return { ok: false, reason: "The search text must be a string of at most 120 characters.", field: "query" };
    }
    if (!["default", "low", "high"].includes(sort)) {
      return { ok: false, reason: "Choose Recommended, Price: low to high, or Price: high to low.", field: "sort" };
    }
    this.query = query;
    this.sort = sort;
    this.version += 1;
    this.render();
    return { ok: true, state: this.getState() };
  }

  resetFilters() {
    this.query = "";
    this.sort = "default";
    this.version += 1;
    this.doc.getElementById("search").value = "";
    this.doc.getElementById("sort").value = "default";
    this.render();
    return { ok: true, state: this.getState() };
  }

  getListingDetails(id) {
    const item = ITEMS.find((entry) => entry.id === id);
    if (!item) {
      return { ok: false, reason: "That listing is not in the current sample inventory.", field: "id" };
    }
    return { ok: true, listing: { ...item } };
  }

  visibleItems() {
    const needle = this.query.trim().toLowerCase();
    const visible = ITEMS.filter((item) => {
      const haystack = `${item.name} ${item.route} ${item.duration} ${item.features}`.toLowerCase();
      return haystack.includes(needle);
    });
    if (this.sort === "low") {
      visible.sort((left, right) => left.priceInr - right.priceInr);
    } else if (this.sort === "high") {
      visible.sort((left, right) => right.priceInr - left.priceInr);
    }
    return visible;
  }

  render() {
    this.doc.getElementById("cards").innerHTML = this.visibleItems().map((item) => `
      <article class="card">
        <div class="visual"><span>Sample listing</span></div>
        <div class="body">
          <h3>${item.name}</h3>
          <div class="location">⌖ ${item.route}</div>
          <div class="price">${money(item.priceInr)} <small>/trip</small></div>
          <div class="features">${item.duration}<br>${item.features}</div>
          <button data-id="${item.id}">View details ↗</button>
        </div>
      </article>
    `).join("");
  }
}

export class App {
  static page = new MoveSmartPage();
}

App.page.start();
