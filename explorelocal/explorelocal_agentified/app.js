import catalogRows from "./data.json" with { type: "json" };

const items = catalogRows.map(([name, location, duration, price, features], index) => ({
  id: `listing-${index + 1}`,
  name,
  location,
  duration,
  price,
  features,
}));

const money = (value) => `₹${value.toLocaleString("en-IN")}`;

const copyListing = (listing) => ({ ...listing });

class ExploreLocalPage {
  constructor() {
    this.query = "";
    this.sort = "default";
  }

  catalogIds() {
    return items.map((item) => item.id);
  }

  filterItems(query = "", sort = "default") {
    const needle = query.trim().toLowerCase();
    let matches = items.filter((item) =>
      `${item.name} ${item.location} ${item.duration} ${item.features}`
        .toLowerCase()
        .includes(needle)
    );
    if (sort === "low") {
      matches = [...matches].sort((a, b) => a.price - b.price);
    } else if (sort === "high") {
      matches = [...matches].sort((a, b) => b.price - a.price);
    }
    return matches.map(copyListing);
  }

  searchListings(query = "", sort = "default") {
    if (query.length > 100) {
      return { ok: false, reason: "The search text must be 100 characters or fewer." };
    }
    if (!["default", "low", "high"].includes(sort)) {
      return { ok: false, reason: "Choose Recommended, Price: low to high, or Price: high to low." };
    }
    return {
      ok: true,
      query,
      sort,
      listings: this.filterItems(query, sort),
    };
  }

  getState() {
    const inventoryNote = document.getElementById("inventory-note");
    const footerNote = document.getElementById("footer-note");
    return {
      catalog: items.map(copyListing),
      filters: {
        query: this.query,
        sort: this.sort,
      },
      listings: this.filterItems(this.query, this.sort),
      pageFacts: {
        inventoryNote: inventoryNote?.textContent.trim() || "",
        footerNote: footerNote?.textContent.trim() || "",
        partnerLinks: {
          movesmart: "../../movesmart/movesmart_agentified/",
          stayscape: "../../stayscape/stayscape_agentified/",
        },
      },
    };
  }

  search(query = "", sort = "default") {
    const result = this.searchListings(query, sort);
    if (!result.ok) {
      return result;
    }
    this.query = query;
    this.sort = sort;
    const searchInput = document.getElementById("search");
    const sortSelect = document.getElementById("sort");
    searchInput.value = query;
    sortSelect.value = sort;
    this.render(result.listings);
    return this.getState();
  }

  resetFilters() {
    this.query = "";
    this.sort = "default";
    document.getElementById("search").value = "";
    document.getElementById("sort").value = "default";
    this.render(this.filterItems());
    return this.getState();
  }

  getListingDetails(id) {
    const listing = items.find((item) => item.id === id);
    if (!listing) {
      return { ok: false, reason: "That listing is not in the sample catalog." };
    }
    return {
      ok: true,
      listing: copyListing(listing),
      priceText: `${money(listing.price)} /person`,
      notice: "Fictional demo listing.",
    };
  }

  viewDetails(id) {
    const result = this.getListingDetails(id);
    if (!result.ok) {
      return result;
    }
    const listing = result.listing;
    const text = `${listing.name}\n${listing.location}\n${listing.duration}\nPrice: ${result.priceText}\n${listing.features}\n${result.notice}`;
    if (typeof alert !== "undefined") {
      alert(text);
    }
    return result;
  }

  render(listings) {
    document.getElementById("cards").innerHTML = listings.map((listing) => `
      <article class="card">
        <div class="visual"><span>Sample listing</span></div>
        <div class="body">
          <h3>${listing.name}</h3>
          <div class="location">⌖ ${listing.location}</div>
          <div class="price">${money(listing.price)} <small>/person</small></div>
          <div class="features">${listing.duration}<br>${listing.features}</div>
          <button data-i="${listing.id}">View details ↗</button>
        </div>
      </article>
    `).join("");
  }

  start() {
    this.render(this.filterItems());
    document.getElementById("search").oninput = () =>
      this.search(document.getElementById("search").value, document.getElementById("sort").value);
    document.getElementById("sort").onchange = () =>
      this.search(document.getElementById("search").value, document.getElementById("sort").value);
    document.getElementById("reset").onclick = () => this.resetFilters();
    document.getElementById("cards").onclick = (event) => {
      const button = event.target.closest("[data-i]");
      if (button) {
        this.viewDetails(button.dataset.i);
      }
    };
    document.getElementById("openBanner").onclick = (event) => {
      event.preventDefault();
      document.getElementById("assistant").scrollIntoView?.({ behavior: "smooth" });
    };
  }
}

export class App {
  static page = new ExploreLocalPage();
}

if (typeof document !== "undefined") {
  App.page.start();
}
