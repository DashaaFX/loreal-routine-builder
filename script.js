/* Get references to DOM elements */
const categoryFilter = document.getElementById("categoryFilter");
const productsContainer = document.getElementById("productsContainer");
const chatForm = document.getElementById("chatForm");
const chatWindow = document.getElementById("chatWindow");
const generateRoutineBtn = document.getElementById("generateRoutine");
const userInputField = document.getElementById("userInput");
const selectedProductsListEl = document.getElementById("selectedProductsList");
const productSearchInput = document.getElementById("productSearch");
const clearCategoryBtn = document.getElementById("clearCategory");

/* Add clear-all button dynamically below selected list */
let clearAllBtn = document.createElement("button");
clearAllBtn.type = "button";
clearAllBtn.className = "clear-all-btn";
clearAllBtn.textContent = "Clear All";
clearAllBtn.style.display = "none"; // hidden until there are selections
clearAllBtn.addEventListener("click", () => {
  selectedProductIds = [];
  persistSelections();
  renderSelectedProducts();
  const currentCategory = categoryFilter.value;
  if (currentCategory) {
    const filteredProducts = cachedProducts.filter(
      (p) => p.category === currentCategory
    );
    displayProducts(filteredProducts);
  }
});

// Append after selectedProductsList container once DOM ready
document.addEventListener("DOMContentLoaded", () => {
  const selectedWrapper = document.querySelector(".selected-products");
  if (selectedWrapper) {
    selectedWrapper.appendChild(clearAllBtn);
  }
});

/* Selection state (array of product IDs) */
let selectedProductIds = [];
let cachedProducts = []; // store all products once loaded
const WORKER_URL = "https://lorealworker.dashnyampuntsagnor.workers.dev/";
/* Flag to allow explicitly showing all products (user opt-in) */
let showAllProducts = false;

/* Conversation history for follow-up questions */
let chatHistory = [
  {
    role: "system",
    content:
      "You are a helpful L'Oréal routine advisor. Only answer questions about skincare, haircare, makeup, fragrance, grooming, suncare, or the generated routine. Politely decline unrelated topics.",
  },
];

/* Show initial placeholder until user selects a category */
productsContainer.innerHTML = `
  <div class="placeholder-message">
    Select a category to view products
  </div>
`;

/* Load product data from JSON file */
async function loadProducts() {
  const response = await fetch("products.json");
  const data = await response.json();
  return data.products; // array of product objects
}

/* Create HTML for displaying product cards */
function displayProducts(products) {
  productsContainer.innerHTML = "";

  products.forEach((product) => {
    const card = document.createElement("div");
    card.className = "product-card";
    card.dataset.id = product.id;

    if (selectedProductIds.includes(product.id)) {
      card.classList.add("selected");
    }

    // Details button -> opens modal
    const detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.className = "desc-toggle-btn";
    detailsBtn.textContent = "Details";
    detailsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openProductModal(product);
    });

    card.innerHTML = `
      <img src="${product.image}" alt="${product.name}">
      <div class="product-info">
        <h3>${product.name}</h3>
        <p>${product.brand}</p>
      </div>
      <div class="selection-indicator" aria-hidden="true">✓</div>
    `;

    // Selection toggle (card click)
    card.addEventListener("click", () => {
      if (selectedProductIds.includes(product.id)) {
        selectedProductIds = selectedProductIds.filter(
          (id) => id !== product.id
        );
      } else {
        selectedProductIds.push(product.id);
      }
      persistSelections();
      displayProducts(products);
      renderSelectedProducts();
    });

    // Build card structure: existing content + details button (modal trigger)
    card.appendChild(detailsBtn);
    productsContainer.appendChild(card);
  });
}

/* --------------------------------------------------
   Combined Filtering (Category + Search Text)
   Called whenever category changes or search input changes.
-------------------------------------------------- */
function updateProductGrid() {
  if (!cachedProducts.length) return; // nothing loaded yet
  const categoryValue = categoryFilter.value;
  const query = (productSearchInput?.value || "").trim().toLowerCase();
  // If no category and no query and user hasn't opted to show all, show a gentle placeholder
  if (!categoryValue && !query && !showAllProducts) {
    productsContainer.innerHTML = `
      <div class="placeholder-message">
        <p><strong>Welcome!</strong> Pick a category or type a search to explore products.</p>
        <button type="button" class="show-all-btn" id="showAllBtn">Show All Products</button>
      </div>
    `;
    const showAllBtn = document.getElementById("showAllBtn");
    if (showAllBtn) {
      showAllBtn.addEventListener("click", () => {
        showAllProducts = true;
        displayProducts(cachedProducts);
      });
    }
    return;
  }

  // Start with full list (or still full if showAllProducts) then narrow
  let filtered = cachedProducts;
  if (categoryValue) {
    filtered = filtered.filter((p) => p.category === categoryValue);
  }
  if (query) {
    filtered = filtered.filter((p) => {
      return (
        p.name.toLowerCase().includes(query) ||
        p.brand.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query)
      );
    });
  }

  if (!filtered.length) {
    productsContainer.innerHTML = `<div class="placeholder-message">No products match your search.</div>`;
    return;
  }
  displayProducts(filtered);
}

/* Render selected products list */
function renderSelectedProducts() {
  const listEl = document.getElementById("selectedProductsList");
  listEl.innerHTML = "";
  if (!selectedProductIds.length) {
    listEl.innerHTML = `<div class="empty-selected">No products selected yet.</div>`;
    return;
  }
  selectedProductIds.forEach((id) => {
    const product = cachedProducts.find((p) => p.id === id);
    if (!product) return;
    const item = document.createElement("div");
    item.className = "selected-product-item";
    item.innerHTML = `
      <span class="selected-name">${product.name}</span>
      <button class="remove-btn" title="Remove ${product.name}" aria-label="Remove ${product.name}">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
    item.querySelector(".remove-btn").addEventListener("click", () => {
      selectedProductIds = selectedProductIds.filter((pid) => pid !== id);
      persistSelections();
      const currentCategory = categoryFilter.value;
      if (currentCategory) {
        const filteredProducts = cachedProducts.filter(
          (p) => p.category === currentCategory
        );
        displayProducts(filteredProducts);
      }
      renderSelectedProducts();
    });
    listEl.appendChild(item);
  });
  // Show or hide clear-all button
  clearAllBtn.style.display = selectedProductIds.length
    ? "inline-block"
    : "none";
}

/* Filter and display products when category changes */
// (moved) cachedProducts declared above

categoryFilter.addEventListener("change", async (e) => {
  if (!cachedProducts.length) {
    cachedProducts = await loadProducts();
  }
  // Reset explicit show-all choice when user interacts with filters
  showAllProducts = false;
  updateProductGrid();
});

// Search input live filtering
if (productSearchInput) {
  productSearchInput.addEventListener("input", () => {
    // Reset explicit show-all choice when user searches
    showAllProducts = false;
    updateProductGrid();
  });
}

// Clear category filter button
if (clearCategoryBtn) {
  clearCategoryBtn.addEventListener("click", () => {
    categoryFilter.value = ""; // reset to All Categories
    // Clearing category returns to placeholder unless user clicks Show All again
    showAllProducts = false;
    updateProductGrid();
  });
}

/* Initial load: fetch all once (optional to show all) */
(async function initialLoad() {
  try {
    cachedProducts = await loadProducts();
    // Restore previous selections from localStorage
    restoreSelections();
    // Optionally show all products before filter selection:
    // displayProducts(cachedProducts);
    // If a category already chosen (unlikely on first load) or search typed, apply filters
    updateProductGrid();
  } catch (e) {
    console.error("Failed to load products", e);
    productsContainer.innerHTML = `<div class="placeholder-message">Could not load products.</div>`;
  }
})();

/* Chat form submission handler - placeholder for OpenAI integration */
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userText = userInputField.value.trim();
  if (!userText) return;
  userInputField.value = "";

  // Append user message
  appendChatMessage("user", userText);
  chatHistory.push({ role: "user", content: userText });

  // Guard: only allow relevant topics
  const allowedKeywords = [
    "skin",
    "skincare",
    "routine",
    "hair",
    "makeup",
    "fragrance",
    "suncare",
    "grooming",
    "product",
    "moisturizer",
    "cleanser",
    "serum",
    "spf",
    "toner",
    // routine specific step words
    "morning",
    "evening",
    "night",
    "step",
    "steps",
    "order",
  ];
  const isRelevant = allowedKeywords.some((kw) =>
    userText.toLowerCase().includes(kw)
  );
  if (!isRelevant) {
    appendChatMessage(
      "ai",
      "I can help with skincare, haircare, makeup, fragrance, and routine questions. Could you ask something related to those?"
    );
    chatHistory.push({
      role: "assistant",
      content:
        "I can help with skincare, haircare, makeup, fragrance, and routine questions. Could you ask something related to those?",
    });
    return;
  }

  // Build messages with history (truncate if too long)
  // Send full history so follow-up questions can reference earlier routine details
  const historyForSend = chatHistory; // (Could implement token length safeguards later)
  appendChatMessage("ai", "Thinking…");

  try {
    const response = await fetch(WORKER_URL + "openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o", messages: historyForSend }),
    });
    const data = await response.json();
    const aiText =
      data.choices?.[0]?.message?.content || "No response received.";
    replaceLastThinking(aiText);
    chatHistory.push({ role: "assistant", content: aiText });
  } catch (err) {
    console.error(err);
    replaceLastThinking(
      "Sorry, there was a problem fetching an answer. Please try again."
    );
    chatHistory.push({
      role: "assistant",
      content:
        "Sorry, there was a problem fetching an answer. Please try again.",
    });
  }
});

/* Rebuild selected list after any programmatic change */
function updateSelectedList() {
  renderSelectedProducts();
}

/* --------------------------------------------------
   Routine Generation & OpenAI Integration
   - Builds a concise context from selected products
   - Sends messages array to worker endpoint (proxying OpenAI)
-------------------------------------------------- */
generateRoutineBtn.addEventListener("click", async () => {
  if (!selectedProductIds.length) {
    alert("Select at least one product to generate a routine.");
    return;
  }

  // Collect selected product objects (only those selected)
  const selectedProducts = cachedProducts.filter((p) =>
    selectedProductIds.includes(p.id)
  );

  // Build minimal JSON payload (only required fields)
  const productPayload = selectedProducts.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.category,
    description: p.description,
  }));

  const jsonString = JSON.stringify(productPayload, null, 2);

  // Single user message for chat + history (truncate visual display if lengthy)
  const displaySnippet = jsonString.split("\n").slice(0, 15).join("\n");
  const truncated = jsonString.split("\n").length > 15 ? "\n…" : "";
  const userRoutineRequest = `Please generate a personalized skincare / haircare routine using ONLY these selected products (JSON array). Provide Morning and Evening sections if applicable, in ordered steps with concise rationale. If a product should be used in both routines, state it clearly. Avoid recommending items not in the list.\n\nSelectedProductsJSON = ${jsonString}`;

  appendChatMessage(
    "user",
    `Generate a personalized routine based on these selected products (JSON shown):\n${displaySnippet}${truncated}`
  );
  // Persist this request in chat history
  chatHistory.push({ role: "user", content: userRoutineRequest });

  const routineMessages = [chatHistory[0], { role: "user", content: userRoutineRequest }];

  try {
    appendChatMessage("ai", "Thinking… (contacting AI)");
    const response = await fetch(WORKER_URL + "openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o", messages: routineMessages }),
    });
    const data = await response.json();
    const aiText =
      data.choices?.[0]?.message?.content || "No response received.";
    replaceLastThinking(aiText);
    chatHistory.push({ role: "assistant", content: aiText });
  } catch (err) {
    console.error(err);
    replaceLastThinking(
      "Sorry, there was a problem generating your routine. Please try again."
    );
  }
});

/* Append chat message helper */
function appendChatMessage(role, text) {
  const div = document.createElement("div");
  div.className = `chat-message ${role}`;
  if (role === "ai") {
    // Format for readability: Bullet points, spacing, preserve line breaks
    div.innerHTML = formatAIText(text);
  } else {
    div.textContent = text;
  }
  chatWindow.appendChild(div);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// Helper to format AI text for readability
function formatAIText(text) {
  // Split into paragraphs by double line breaks
  const paragraphs = text.split(/\n\s*\n/);
  return paragraphs
    .map((para) => {
      // Bullet points: lines starting with '-', '*', or numbered lists
      const lines = para.split(/\n/);
      if (
        lines.length > 1 &&
        lines.every((l) => /^\s*(-|\*|\d+\.)\s+/.test(l))
      ) {
        // All lines are bullets or numbered
        return (
          "<ul>" +
          lines
            .map((l) => {
              // Remove bullet/number and wrap in <li>
              return "<li>" + l.replace(/^\s*(-|\*|\d+\.)\s+/, "") + "</li>";
            })
            .join("") +
          "</ul>"
        );
      } else {
        // For mixed or normal text, preserve line breaks
        return (
          "<p>" +
          lines
            .map((l) => {
              // If line is a bullet, wrap in <li> inside <ul>
              if (/^\s*(-|\*|\d+\.)\s+/.test(l)) {
                return (
                  "<ul><li>" +
                  l.replace(/^\s*(-|\*|\d+\.)\s+/, "") +
                  "</li></ul>"
                );
              }
              return l;
            })
            .join("<br>") +
          "</p>"
        );
      }
    })
    .join("<br>");
}

/* Replace placeholder 'Thinking…' message with final content */
function replaceLastThinking(newText) {
  const messages = chatWindow.querySelectorAll(".chat-message.ai");
  const last = messages[messages.length - 1];
  if (last) {
    last.innerHTML = formatAIText(newText);
  } else {
    appendChatMessage("ai", newText);
  }
}

/* --------------------------------------------------
   Product Modal Logic
-------------------------------------------------- */
const modal = document.getElementById("productModal");
const modalTitle = document.getElementById("modalTitle");
const modalBrand = document.getElementById("modalBrand");
const modalCategory = document.getElementById("modalCategory");
const modalDescription = document.getElementById("modalDescription");
const modalImage = document.getElementById("modalImage");

function openProductModal(product) {
  if (!modal) return;
  modalTitle.textContent = product.name;
  modalBrand.textContent = product.brand;
  modalCategory.textContent = product.category;
  modalDescription.textContent = product.description;
  modalImage.src = product.image;
  modalImage.alt = product.name;
  modal.classList.remove("hidden");
  // Trap focus: focus close button
  const closeBtn = modal.querySelector(".modal-close");
  if (closeBtn) closeBtn.focus();
  document.addEventListener("keydown", escHandler);
}

function closeProductModal() {
  if (!modal) return;
  modal.classList.add("hidden");
  document.removeEventListener("keydown", escHandler);
}

function escHandler(e) {
  if (e.key === "Escape") {
    closeProductModal();
  }
}

// Overlay / close button click
if (modal) {
  modal.addEventListener("click", (e) => {
    if (e.target.matches("[data-close]")) {
      closeProductModal();
    }
  });
}

/* --------------------------------------------------
   Persistence (localStorage)
-------------------------------------------------- */
function persistSelections() {
  try {
    localStorage.setItem(
      "selectedProductIds",
      JSON.stringify(selectedProductIds)
    );
  } catch (e) {
    console.warn("Could not save selections", e);
  }
}

function restoreSelections() {
  try {
    const raw = localStorage.getItem("selectedProductIds");
    if (raw) {
      const ids = JSON.parse(raw);
      if (Array.isArray(ids)) {
        selectedProductIds = ids;
      }
    }
    renderSelectedProducts();
  } catch (e) {
    console.warn("Could not restore selections", e);
  }
}
