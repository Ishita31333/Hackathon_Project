const listings = [
  {
    id: "palm-pine",
    name: "Palm & Pine Boutique",
    location: "Candolim, Goa",
    room: "Quiet garden room",
    priceNightly: 6500,
    features: "Breakfast · Pool · Quiet wing",
  },
  {
    id: "cove-house",
    name: "The Cove House",
    location: "Ashwem, Goa",
    room: "Deluxe sea-view room",
    priceNightly: 8200,
    features: "Sea view · Balcony · Breakfast",
  },
  {
    id: "casa-solara",
    name: "Casa Solara",
    location: "Anjuna, Goa",
    room: "Courtyard queen room",
    priceNightly: 5900,
    features: "Quiet courtyard · Wi-Fi",
  },
  {
    id: "monsoon-manor",
    name: "Monsoon Manor",
    location: "Panaji, Goa",
    room: "Heritage comfort room",
    priceNightly: 4800,
    features: "Heritage stay · Breakfast",
  },
];

const money = (amount) => `₹${amount.toLocaleString("en-IN")}`;

export class StayScapePage {
  constructor(documentRef) {
    this.document = documentRef;
    this.filters = { query: "", sort: "default" };
    this.visibleIds = listings.map((listing) => listing.id);
  }

  catalogIds() {
    return listings.map((listing) => listing.id);
  }

  getState() {
    return {
      inventory: listings.map((listing) => ({
        ...listing,
        priceLabel: `${money(listing.priceNightly)} /night`,
      })),
      filters: { ...this.filters },
      visibleIds: [...this.visibleIds],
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

  applyFilters(args) {
    const query = args.query === undefined ? this.filters.query : args.query;
    const sort = args.sort === undefined ? this.filters.sort : args.sort;
    if (typeof query !== "string" || query.length > 80) {
      return { ok: false, reason: "Search text must be 80 characters or fewer.", field: "query" };
    }
    if (!["default", "low", "high"].includes(sort)) {
      return { ok: false, reason: "Choose Recommended, Price: low to high, or Price: high to low.", field: "sort" };
    }

    this.filters = { query, sort };
    const needle = query.trim().toLowerCase();
    const matches = listings.filter((listing) =>
      `${listing.name} ${listing.location} ${listing.room} ${listing.features}`
        .toLowerCase()
        .includes(needle)
    );
    if (sort === "low") {
      matches.sort((a, b) => a.priceNightly - b.priceNightly);
    } else if (sort === "high") {
      matches.sort((a, b) => b.priceNightly - a.priceNightly);
    }
    this.visibleIds = matches.map((listing) => listing.id);
    this.render(matches);
    return { ok: true, state: this.getState() };
  }

  resetFilters() {
    return this.applyFilters({ query: "", sort: "default" });
  }

  getListingDetails(id) {
    const listing = listings.find((item) => item.id === id);
    if (!listing) {
      return { ok: false, reason: "That sample listing is not in the StayScape catalog." };
    }
    return {
      ok: true,
      listing: {
        ...listing,
        priceLabel: `${money(listing.priceNightly)} /night`,
        demo: true,
      },
    };
  }

  viewDetails(id) {
    const result = this.getListingDetails(id);
    if (!result.ok) {
      return result;
    }
    const listing = result.listing;
    window.alert(
      `${listing.name}\n${listing.location}\n${listing.room}\nPrice: ${listing.priceLabel}\n${listing.features}\nFictional demo listing.`
    );
    return result;
  }

  render(matches) {
    const cards = this.document.getElementById("cards");
    cards.innerHTML = matches
      .map(
        (listing) => `<article class="card">
          <div class="visual"><span>Sample listing</span></div>
          <div class="body">
            <h3>${listing.name}</h3>
            <div class="location">⌖ ${listing.location}</div>
            <div class="price">${money(listing.priceNightly)} <small>/night</small></div>
            <div class="features">${listing.room}<br>${listing.features}</div>
            <button data-i="${listing.id}">View details ↗</button>
          </div>
        </article>`
      )
      .join("");
  }
}

export class App {
  static page = null;

  static initialize(documentRef = document) {
    const page = new StayScapePage(documentRef);
    App.page = page;
    const search = documentRef.getElementById("search");
    const sort = documentRef.getElementById("sort");
    const reset = documentRef.getElementById("reset");
    const cards = documentRef.getElementById("cards");

    const apply = () => page.applyFilters({ query: search.value, sort: sort.value });
    search.oninput = apply;
    sort.onchange = apply;
    reset.onclick = () => {
      search.value = "";
      sort.value = "default";
      page.resetFilters();
    };
    cards.onclick = (event) => {
      const button = event.target.closest("[data-i]");
      if (button) {
        page.viewDetails(button.dataset.i);
      }
    };
    page.applyFilters({ query: "", sort: "default" });
  }
}

if (typeof window !== "undefined") {
  App.initialize();
}
