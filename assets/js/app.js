const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const CART_KEY = "printbox_cart";
const LEGACY_CART_COUNT_KEY = "printbox_cart_count";
const DELIVERY_PRICE = 80;
const FREE_DELIVERY_FROM = 1000;

function escapeHTML(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatPrice(value) {
  return `${Number(value) || 0} грн`;
}

function getCartItems() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setCartItems(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartCount();
}

function migrateLegacyCartCount() {
  const currentItems = getCartItems();
  if (currentItems.length) return;

  const legacyCount = Number(localStorage.getItem(LEGACY_CART_COUNT_KEY) || "0");
  if (!legacyCount) return;

  const migratedItems = Array.from({ length: legacyCount }, (_, index) => ({
    id: `legacy-${Date.now()}-${index}`,
    name: "Товар",
    description: "Доданий раніше товар",
    price: 0,
    qty: 1,
    image: "",
    meta: [],
  }));

  setCartItems(migratedItems);
  localStorage.removeItem(LEGACY_CART_COUNT_KEY);
}

function getCartCount() {
  return getCartItems().reduce((total, item) => total + Number(item.qty || 1), 0);
}

function getCartSubtotal() {
  return getCartItems().reduce((total, item) => {
    return total + Number(item.price || 0) * Number(item.qty || 1);
  }, 0);
}

function getDeliveryPrice(subtotal) {
  return subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_PRICE;
}

function updateCartCount() {
  $$(".js-cart-count").forEach(badge => {
    badge.textContent = getCartCount();
  });
}

function addItemToCart(item) {
  const items = getCartItems();
  items.push({
    ...item,
    id: item.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    qty: Number(item.qty || 1),
  });
  setCartItems(items);
}

function removeCartItem(id) {
  setCartItems(getCartItems().filter(item => item.id !== id));
  renderCheckout();
}

function clearCart() {
  localStorage.removeItem(CART_KEY);
  localStorage.removeItem(LEGACY_CART_COUNT_KEY);
  updateCartCount();
  renderCheckout();
}

function getActiveFilter(group) {
  return group?.querySelector(".filter-tab.is-active")?.dataset.value || "all";
}

function updateActiveFilter(group, button) {
  $$(".filter-tab", group).forEach(item => item.classList.remove("is-active"));
  button.classList.add("is-active");
}

function applyProductsFilter() {
  const grid = $("#productsGrid");
  if (!grid) return;

  const query = ($("#productsSearch")?.value || "").trim().toLowerCase();
  const category = getActiveFilter($('[data-filter-tabs="products"]')).toLowerCase();
  const cards = $$('[data-product-card]', grid);
  let visibleCount = 0;

  cards.forEach(card => {
    const cardCategory = (card.dataset.category || "").toLowerCase();
    const title = ($(".product-card__title", card)?.textContent || "").toLowerCase();
    const description = ($(".product-card__description", card)?.textContent || "").toLowerCase();

    const matchesCategory = category === "all" || cardCategory === category;
    const matchesQuery = !query || title.includes(query) || description.includes(query);
    const isVisible = matchesCategory && matchesQuery;

    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  const empty = $("#productsEmpty");
  if (empty) empty.hidden = visibleCount > 0;

  const count = $("#productsCount");
  if (count) {
    count.textContent = `Показано: ${visibleCount} / ${cards.length}`;
  }
}

function applyPortfolioFilter() {
  const grid = $("#portfolioGrid");
  if (!grid) return;

  const category = getActiveFilter($('[data-filter-tabs="portfolio"]')).toLowerCase();
  let visibleCount = 0;

  $$('[data-portfolio-card]', grid).forEach(card => {
    const cardCategory = (card.dataset.category || "").toLowerCase();
    const isVisible = category === "all" || cardCategory === category;
    card.hidden = !isVisible;
    if (isVisible) visibleCount += 1;
  });

  const empty = $("#portfolioEmpty");
  if (empty) empty.hidden = visibleCount > 0;
}

function initPortfolioPreview() {
  const cards = $$("[data-portfolio-card]");
  if (!cards.length) return;

  const dialog = document.createElement("div");
  dialog.className = "portfolio-preview";
  dialog.hidden = true;
  dialog.innerHTML = `
    <div class="portfolio-preview__backdrop" data-preview-close></div>
    <div class="portfolio-preview__panel" role="dialog" aria-modal="true" aria-labelledby="portfolioPreviewTitle">
      <button class="portfolio-preview__close" type="button" aria-label="Закрити перегляд" data-preview-close>×</button>
      <img class="portfolio-preview__image" alt="" />
      <div class="portfolio-preview__body">
        <p class="portfolio-preview__eyebrow">Робота з портфоліо</p>
        <h2 class="portfolio-preview__title" id="portfolioPreviewTitle"></h2>
      </div>
    </div>
  `;
  document.body.append(dialog);

  const image = $(".portfolio-preview__image", dialog);
  const title = $(".portfolio-preview__title", dialog);
  let previousFocus = null;

  function closePreview() {
    dialog.hidden = true;
    document.body.classList.remove("is-preview-open");
    previousFocus?.focus();
  }

  function openPreview(card) {
    const cardImage = $("img", card);
    if (!cardImage) return;

    previousFocus = document.activeElement;
    image.src = cardImage.currentSrc || cardImage.src;
    image.alt = cardImage.alt;
    title.textContent = cardImage.alt;
    dialog.hidden = false;
    document.body.classList.add("is-preview-open");
    $(".portfolio-preview__close", dialog)?.focus();
  }

  let fallbackImage = null;

  cards.forEach(card => {
    const cardImage = $("img", card);
    if (!cardImage) return;

    fallbackImage ||= cardImage;
    card.dataset.title = cardImage.alt;
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", `Переглянути роботу: ${cardImage.alt}`);
    card.insertAdjacentHTML("beforeend", `<span class="portfolio-card__caption">${escapeHTML(cardImage.alt)}</span>`);

    card.addEventListener("click", () => openPreview(card));
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPreview(card);
      }
    });
  });

  if (fallbackImage) {
    image.src = fallbackImage.currentSrc || fallbackImage.src;
    image.alt = fallbackImage.alt;
  }

  dialog.addEventListener("click", event => {
    if (event.target.closest("[data-preview-close]")) closePreview();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !dialog.hidden) closePreview();
  });
}

function initFilters() {
  $$('[data-filter-tabs]').forEach(group => {
    group.addEventListener("click", event => {
      const button = event.target.closest(".filter-tab");
      if (!button) return;

      updateActiveFilter(group, button);

      const filterName = group.dataset.filterTabs;
      if (filterName === "products") applyProductsFilter();
      if (filterName === "portfolio") applyPortfolioFilter();
    });
  });

  $("#productsSearch")?.addEventListener("input", applyProductsFilter);
}

function initProductConfigurator() {
  const root = $("#productConfigurator");
  if (!root) return;

  const priceElement = $("#productPrice");
  const addButton = $("#addToCart");
  const fileInput = $("#layoutFile");
  const uploadButton = $("#uploadButton");
  const uploadLabel = uploadButton?.querySelector("span");
  const basePrice = Number(root.dataset.basePrice || 0);
  const productName = root.dataset.productName || $("h1", root)?.textContent?.trim() || "Товар";
  const productDescription = $(".lead", root)?.textContent?.trim() || "";
  const productImage = $(".product-layout__media img", root)?.getAttribute("src") || "";

  function getCurrentPrice() {
    return $$('[data-option-group] .option.is-active', root).reduce((total, option) => {
      return total + Number(option.dataset.price || 0);
    }, basePrice);
  }

  function renderPrice() {
    if (priceElement) priceElement.textContent = String(getCurrentPrice());
  }

  $$('[data-option-group]', root).forEach(group => {
    group.addEventListener("click", event => {
      const option = event.target.closest(".option");
      if (!option) return;

      $$(".option", group).forEach(item => item.classList.remove("is-active"));
      option.classList.add("is-active");
      renderPrice();
    });
  });

  uploadButton?.addEventListener("click", () => fileInput?.click());
  fileInput?.addEventListener("change", () => {
    const fileName = fileInput.files?.[0]?.name;
    if (fileName && uploadLabel) uploadLabel.textContent = fileName;
  });

  addButton?.addEventListener("click", () => {
    const meta = $$('[data-option-group] .option.is-active', root).map(option => option.textContent.trim());

    addItemToCart({
      name: productName,
      description: productDescription,
      price: getCurrentPrice(),
      qty: 1,
      image: productImage,
      meta,
      fileName: fileInput?.files?.[0]?.name || "",
    });

    const originalText = addButton.textContent;
    addButton.textContent = "✓ Додано в кошик";
    addButton.disabled = true;

    window.setTimeout(() => {
      addButton.textContent = originalText;
      addButton.disabled = false;
    }, 1200);
  });

  renderPrice();
}

function createCheckoutItemMarkup(item) {
  const metaLine = Array.isArray(item.meta) && item.meta.length
    ? item.meta.map(escapeHTML).join(", ")
    : escapeHTML(item.description || "Без додаткових параметрів");

  const imageMarkup = item.image
    ? `<img class="order-item__thumb" src="${escapeHTML(item.image)}" alt="${escapeHTML(item.name || "Товар")}" />`
    : `<div class="order-item__placeholder" aria-hidden="true">⬚</div>`;

  const fileMarkup = item.fileName
    ? `<p class="order-item__file">Файл: ${escapeHTML(item.fileName)}</p>`
    : "";

  return `
    <article class="order-item">
      <div class="order-item__left">
        ${imageMarkup}
        <div>
          <h3 class="order-item__name">${escapeHTML(item.name || "Товар")}</h3>
          <p class="order-item__meta">${metaLine}</p>
          ${fileMarkup}
        </div>
      </div>
      <div class="order-item__right">
        <div class="order-item__price">${formatPrice(Number(item.price || 0) * Number(item.qty || 1))}</div>
        <button class="link-button" type="button" data-remove-id="${escapeHTML(item.id || "")}">Видалити</button>
      </div>
    </article>
  `;
}

function renderCheckout() {
  const list = $("#checkoutItems");
  if (!list) return;

  const items = getCartItems();
  const subtotal = getCartSubtotal();
  const delivery = getDeliveryPrice(subtotal);
  const total = subtotal + delivery;

  list.innerHTML = items.length
    ? items.map(createCheckoutItemMarkup).join("")
    : `
      <div class="checkout-empty">
        <p class="checkout-empty__title">Кошик порожній</p>
        <p class="checkout-empty__text">Додайте товари з каталогу або сторінки продукту, і вони з’являться тут.</p>
        <a class="button button--primary" href="./products.html">Перейти до каталогу</a>
      </div>
    `;

  const deliveryText = delivery === 0 ? "Безкоштовно" : formatPrice(delivery);

  $("#checkoutSubtotal") && ($("#checkoutSubtotal").textContent = formatPrice(subtotal));
  $("#checkoutDelivery") && ($("#checkoutDelivery").textContent = deliveryText);
  $("#checkoutTotal") && ($("#checkoutTotal").textContent = formatPrice(total));

  const deliveryNote = $("#checkoutDeliveryNote");
  if (deliveryNote) {
    deliveryNote.innerHTML = subtotal >= FREE_DELIVERY_FROM
      ? `<span aria-hidden="true">✅</span><p><strong>У вас безкоштовна доставка</strong><br /><span>Поріг безкоштовної доставки досягнуто</span></p>`
      : `<span aria-hidden="true">✅</span><p><strong>Безкоштовна доставка від ${FREE_DELIVERY_FROM} грн</strong><br /><span>Додайте ще ${formatPrice(Math.max(FREE_DELIVERY_FROM - subtotal, 0))}</span></p>`;
  }

  const clearButton = $("#clearCartButton");
  if (clearButton) clearButton.hidden = items.length === 0;

  $$('[data-remove-id]', list).forEach(button => {
    button.addEventListener("click", () => removeCartItem(button.dataset.removeId));
  });
}

function getCheckoutControls(form) {
  return $$(".field__control[required]", form);
}

function getFormAlert(form) {
  return $(".form-alert", form);
}

function setFieldError(control, message = "") {
  const field = control.closest(".field");
  const error = field?.querySelector(".field__error");

  if (!field || !error) return;

  field.classList.toggle("is-invalid", Boolean(message));
  control.setAttribute("aria-invalid", message ? "true" : "false");

  if (error.id) {
    control.setAttribute("aria-describedby", error.id);
  }

  error.textContent = message;
}

function getCheckoutValidationMessage(control) {
  const value = control.value.trim();

  if (!value) {
    return control.dataset.requiredMessage || "Заповніть це поле";
  }

  if (control.type === "email" && !control.validity.valid) {
    return control.dataset.invalidMessage || "Введіть коректне значення";
  }

  return "";
}

function validateCheckoutControl(control) {
  const message = getCheckoutValidationMessage(control);
  setFieldError(control, message);
  return !message;
}

function validateCheckoutForm(form) {
  const controls = getCheckoutControls(form);
  const invalidControls = controls.filter(control => !validateCheckoutControl(control));
  const alertBox = getFormAlert(form);

  if (alertBox) alertBox.hidden = invalidControls.length === 0;

  if (invalidControls.length) {
    invalidControls[0].focus({ preventScroll: true });
    invalidControls[0].scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return invalidControls.length === 0;
}

function resetCheckoutForm(form) {
  form.reset();

  getCheckoutControls(form).forEach(control => {
    setFieldError(control, "");
  });

  const alertBox = getFormAlert(form);
  if (alertBox) alertBox.hidden = true;
}

function initCheckoutValidation(form) {
  getCheckoutControls(form).forEach(control => {
    control.addEventListener("input", () => {
      validateCheckoutControl(control);

      const hasErrors = getCheckoutControls(form).some(item => item.closest(".field")?.classList.contains("is-invalid"));
      const alertBox = getFormAlert(form);
      if (alertBox) alertBox.hidden = !hasErrors;
    });

    control.addEventListener("blur", () => validateCheckoutControl(control));
  });
}

function initContactForm() {
  const form = $("#contactForm");
  if (!form) return;

  initCheckoutValidation(form);

  form.addEventListener("submit", event => {
    event.preventDefault();

    const isFormValid = validateCheckoutForm(form);
    if (!isFormValid) return;

    alert("Повідомлення відправлено.");
    resetCheckoutForm(form);
  });
}

function initCheckout() {
  if (!$("#checkoutItems")) return;

  const form = $("#checkoutForm");

  renderCheckout();
  $("#clearCartButton")?.addEventListener("click", clearCart);

  if (form) {
    initCheckoutValidation(form);

    form.addEventListener("submit", event => {
      event.preventDefault();

      const isFormValid = validateCheckoutForm(form);
      if (!isFormValid) return;

      if (!getCartItems().length) {
        alert("Ваш кошик порожній. Додайте товар перед оформленням замовлення.");
        return;
      }

      alert("Замовлення підтверджено.");
      clearCart();
      resetCheckoutForm(form);
    });
  }
}

function closeMobileMenu(header) {
  const button = $(".menu-toggle", header);
  if (!button) return;

  header.classList.remove("is-open");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Відкрити меню");
}

function openMobileMenu(header) {
  const button = $(".menu-toggle", header);
  if (!button) return;

  header.classList.add("is-open");
  button.setAttribute("aria-expanded", "true");
  button.setAttribute("aria-label", "Закрити меню");
}

function initMobileMenu() {
  const header = $(".site-header");
  const button = $(".menu-toggle", header || document);
  const nav = $(".nav", header || document);

  if (!header || !button || !nav) return;

  button.addEventListener("click", () => {
    const isOpen = header.classList.contains("is-open");
    if (isOpen) closeMobileMenu(header);
    else openMobileMenu(header);
  });

  nav.addEventListener("click", event => {
    if (event.target.closest(".nav__link")) {
      closeMobileMenu(header);
    }
  });

  document.addEventListener("click", event => {
    if (!header.classList.contains("is-open")) return;
    if (!header.contains(event.target)) closeMobileMenu(header);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMobileMenu(header);
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) closeMobileMenu(header);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  migrateLegacyCartCount();
  updateCartCount();
  initMobileMenu();
  initFilters();
  initPortfolioPreview();
  initProductConfigurator();
  initCheckout();
  initContactForm();
  applyProductsFilter();
  applyPortfolioFilter();
});
