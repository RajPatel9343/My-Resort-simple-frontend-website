// Mobile navigation menu
const menuButton = document.querySelector(".nav-toggle");
const menu = document.querySelector("#main-nav");

if (menuButton && menu) {
  document.documentElement.classList.add("js");
  function setMenu(isOpen) {
    menu.classList.toggle("open", isOpen);
    menuButton.setAttribute("aria-expanded", String(isOpen));
  }
  menuButton.addEventListener("click", function () {
    setMenu(!menu.classList.contains("open"));
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
}

// Phase 8 + 9: booking estimate, demo request storage and history.
const BOOKING_STORAGE_KEY = "myResortDemoBookings";
const CURRENT_BOOKING_KEY = "myResortCurrentBookingId";

function readBookings() {
  try {
    const saved = JSON.parse(localStorage.getItem(BOOKING_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  }).format(amount);
}

function formatDate(dateString) {
  if (!dateString) return "Not provided";
  const date = new Date(dateString + "T00:00:00");
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// Booking form page
const bookingForm = document.querySelector("#resort-booking-form");
if (bookingForm) {
  const roomSelect = bookingForm.querySelector("#room");
  const checkinInput = bookingForm.querySelector("#checkin");
  const checkoutInput = bookingForm.querySelector("#checkout");
  const rateOutput = bookingForm.querySelector("#summary-rate");
  const nightsOutput = bookingForm.querySelector("#summary-nights");
  const totalOutput = bookingForm.querySelector("#summary-total");
  const messageOutput = bookingForm.querySelector("#summary-message");
  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().split("T")[0];
  checkinInput.min = localToday;
  checkoutInput.min = localToday;

  function updateBookingEstimate() {
    const selectedRoom = roomSelect.options[roomSelect.selectedIndex];
    const rate = Number(selectedRoom.dataset.price || 0);
    const checkin = checkinInput.value;
    const checkout = checkoutInput.value;
    rateOutput.textContent = rate ? money.format(rate) + " / night" : "Select a room";
    if (checkin) {
      checkoutInput.min = checkin > localToday ? checkin : localToday;
      checkoutInput.setCustomValidity(checkout && checkout <= checkin ? "Check-out must be after check-in." : "");
    } else {
      checkoutInput.setCustomValidity("");
    }
    if (rate && checkin && checkout && checkout > checkin) {
      const nights = Math.round((new Date(checkout + "T00:00:00") - new Date(checkin + "T00:00:00")) / 86400000);
      nightsOutput.textContent = nights + (nights === 1 ? " night" : " nights");
      totalOutput.textContent = money.format(rate * nights);
      messageOutput.textContent = "Estimate only. Final availability and charges must be confirmed by the resort.";
    } else {
      nightsOutput.textContent = "—";
      totalOutput.textContent = "₹0";
      messageOutput.textContent = "Choose a room and valid dates to calculate your estimate.";
    }
  }

  [roomSelect, checkinInput, checkoutInput, bookingForm.querySelector("#guests")].forEach(function (field) {
    field.addEventListener("change", function () {
      bookingForm.querySelector("#guests").setCustomValidity("");
      updateBookingEstimate();
    });
  });

  bookingForm.addEventListener("submit", function (event) {
    event.preventDefault();
    updateBookingEstimate();
    if (!bookingForm.checkValidity()) {
      bookingForm.reportValidity();
      return;
    }
    const selectedRoom = roomSelect.options[roomSelect.selectedIndex];
    const rate = Number(selectedRoom.dataset.price || 0);
    const nights = Math.round((new Date(checkoutInput.value + "T00:00:00") - new Date(checkinInput.value + "T00:00:00")) / 86400000);
    const guestCount = Number(bookingForm.querySelector("#guests").value);
    const roomCapacity = selectedRoom.value === "large" ? 4 : 2;
    if (guestCount > roomCapacity) {
      const guestField = bookingForm.querySelector("#guests");
      guestField.setCustomValidity("This room category accommodates up to " + roomCapacity + " guests.");
      guestField.reportValidity();
      return;
    }
    bookingForm.querySelector("#guests").setCustomValidity("");
    if (!rate || nights < 1) {
      checkoutInput.setCustomValidity("Check-out must be after check-in.");
      checkoutInput.reportValidity();
      return;
    }
    checkoutInput.setCustomValidity("");
    const booking = {
      id: "MR-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      createdAt: new Date().toISOString(),
      name: bookingForm.querySelector("#fullname").value.trim(),
      email: bookingForm.querySelector("#email").value.trim(),
      phone: bookingForm.querySelector("#phone").value.trim(),
      room: selectedRoom.textContent.split("—")[0].trim(),
      checkin: checkinInput.value,
      checkout: checkoutInput.value,
      guests: Number(bookingForm.querySelector("#guests").value),
      requests: bookingForm.querySelector("#requests").value.trim(),
      rate: rate,
      nights: nights,
      total: rate * nights,
      status: "Demo request — not confirmed",
      bookingStatus: "Pending review"
    };
    const bookings = readBookings();
    bookings.unshift(booking);
    try {
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings));
      sessionStorage.setItem(CURRENT_BOOKING_KEY, booking.id);
      window.location.href = "booking-confirmation.html";
    } catch (error) {
      const feedback = document.querySelector("#booking-feedback");
      if (feedback) {
        feedback.textContent = "Your browser could not save this demo request. Check that local storage is enabled, then try again.";
        feedback.classList.add("is-visible");
      }
    }
  });
  updateBookingEstimate();
}

// Confirmation page
const confirmationPanel = document.querySelector("#confirmation-details");
if (confirmationPanel) {
  const bookingId = sessionStorage.getItem(CURRENT_BOOKING_KEY);
  const booking = readBookings().find(function (item) { return item.id === bookingId; });
  if (booking) {
    const values = {
      "confirmation-reference": booking.id,
      "confirmation-name": booking.name,
      "confirmation-room": booking.room,
      "confirmation-dates": formatDate(booking.checkin) + " – " + formatDate(booking.checkout),
      "confirmation-guests": booking.guests + (booking.guests === 1 ? " guest" : " guests"),
      "confirmation-total": formatMoney(booking.total)
    };
    Object.keys(values).forEach(function (id) {
      const element = document.getElementById(id);
      if (element) element.textContent = values[id];
    });
  } else {
    confirmationPanel.innerHTML = '<p>No recent demo booking was found in this browser. You can start a new booking request.</p><a class="button" href="booking.html">Start a booking</a>';
  }
}

// Booking history page
const historyList = document.querySelector("#booking-history-list");
if (historyList) {
  const emptyMessage = document.querySelector("#booking-history-empty");
  const clearButton = document.querySelector("#clear-booking-history");
  function renderBookingHistory() {
    const bookings = readBookings();
    historyList.textContent = "";
    if (emptyMessage) emptyMessage.hidden = bookings.length > 0;
    if (clearButton) clearButton.hidden = bookings.length === 0;
    bookings.forEach(function (booking) {
      const card = document.createElement("article");
      card.className = "history-card";
      const heading = document.createElement("h2");
      heading.textContent = booking.room + " booking request";
      const status = document.createElement("p");
      status.className = "history-status";
      status.textContent = "Booking status: " + (booking.bookingStatus || "Pending review") + " · " + (booking.status || "Demo request — not confirmed");
      const details = document.createElement("dl");
      [
        ["Reference", booking.id],
        ["Guest", booking.name],
        ["Stay", formatDate(booking.checkin) + " – " + formatDate(booking.checkout)],
        ["Guests", String(booking.guests)],
        ["Nights", String(booking.nights)],
        ["Estimated total", formatMoney(booking.total)]
      ].forEach(function (pair) {
        const wrapper = document.createElement("div");
        const term = document.createElement("dt");
        const value = document.createElement("dd");
        term.textContent = pair[0];
        value.textContent = pair[1];
        wrapper.append(term, value);
        details.appendChild(wrapper);
      });
      const receiptLink = document.createElement("a");
      receiptLink.className = "button button-outline";
      receiptLink.href = "booking-receipt.html?id=" + encodeURIComponent(booking.id);
      receiptLink.textContent = "View / print receipt";
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "button button-outline history-delete";
      removeButton.textContent = "Delete this request";
      removeButton.dataset.bookingId = booking.id;
      card.append(heading, status, details, receiptLink, removeButton);
      historyList.appendChild(card);
    });
  }
  historyList.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-booking-id]");
    if (!button) return;
    const remaining = readBookings().filter(function (item) { return item.id !== button.dataset.bookingId; });
    localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(remaining));
    renderBookingHistory();
  });
  if (clearButton) {
    clearButton.addEventListener("click", function () {
      if (window.confirm("Delete all demo booking requests saved in this browser?")) {
        localStorage.removeItem(BOOKING_STORAGE_KEY);
        renderBookingHistory();
      }
    });
  }
  renderBookingHistory();
}


// Phase 10: local demo admin dashboard (not a secure production admin system).
const adminList = document.querySelector("#admin-booking-list");
if (adminList) {
  const searchInput = document.querySelector("#admin-search");
  const filterInput = document.querySelector("#admin-filter");
  const emptyOutput = document.querySelector("#admin-empty");
  const countOutput = document.querySelector("#admin-result-count");

  function adminMoney(amount) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency", currency: "INR", maximumFractionDigits: 0
    }).format(Number(amount) || 0);
  }

  function updateAdminStats(bookings) {
    const reviewed = bookings.filter(function (item) { return item.adminStatus === "reviewed"; }).length;
    const totalValue = bookings.reduce(function (sum, item) { return sum + (Number(item.total) || 0); }, 0);
    document.querySelector("#admin-total").textContent = String(bookings.length);
    document.querySelector("#admin-new").textContent = String(bookings.length - reviewed);
    document.querySelector("#admin-reviewed").textContent = String(reviewed);
    document.querySelector("#admin-value").textContent = adminMoney(totalValue);
  }

  function makeAdminDetail(label, value) {
    const wrapper = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = label;
    description.textContent = value;
    wrapper.append(term, description);
    return wrapper;
  }

  function renderAdminDashboard() {
    const bookings = readBookings();
    updateAdminStats(bookings);
    const query = (searchInput.value || "").trim().toLowerCase();
    const filter = filterInput.value;
    const filtered = bookings.filter(function (booking) {
      const reviewed = booking.adminStatus === "reviewed";
      const matchesFilter = filter === "all" || (filter === "reviewed" ? reviewed : !reviewed);
      const searchable = [booking.id, booking.name, booking.email, booking.room, booking.phone].join(" ").toLowerCase();
      return matchesFilter && searchable.includes(query);
    });

    adminList.textContent = "";
    countOutput.textContent = filtered.length + (filtered.length === 1 ? " request shown" : " requests shown");
    emptyOutput.hidden = filtered.length > 0;

    filtered.forEach(function (booking) {
      const card = document.createElement("article");
      card.className = "admin-booking-card";

      const top = document.createElement("div");
      top.className = "admin-card-top";
      const heading = document.createElement("h3");
      heading.textContent = booking.room + " — " + (booking.name || "Guest");
      const status = document.createElement("span");
      status.className = "admin-status " + (booking.adminStatus === "reviewed" ? "is-reviewed" : "is-new");
      status.textContent = booking.adminStatus === "reviewed" ? "Reviewed (demo)" : "New (demo)";
      top.append(heading, status);

      const details = document.createElement("dl");
      details.className = "admin-details";
      [
        ["Reference", booking.id],
        ["Email", booking.email || "Not provided"],
        ["Phone", booking.phone || "Not provided"],
        ["Stay", formatDate(booking.checkin) + " – " + formatDate(booking.checkout)],
        ["Guests", String(booking.guests || "—")],
        ["Nights", String(booking.nights || "—")],
        ["Estimated total", adminMoney(booking.total)]
      ].forEach(function (pair) { details.appendChild(makeAdminDetail(pair[0], pair[1])); });

      const bookingStatusLabel = document.createElement("p");
      bookingStatusLabel.className = "admin-booking-status-label";
      bookingStatusLabel.textContent = "Reservation workflow status: " + (booking.bookingStatus || "Pending review");

      const actions = document.createElement("div");
      actions.className = "admin-card-actions";
      const statusSelect = document.createElement("select");
      statusSelect.className = "admin-status-select";
      statusSelect.setAttribute("aria-label", "Change reservation workflow status for " + (booking.name || "guest"));
      statusSelect.dataset.adminAction = "booking-status";
      statusSelect.dataset.bookingId = booking.id;
      ["Pending review", "Approved (demo)", "Declined (demo)", "Cancellation requested (demo)", "Cancelled (demo)"].forEach(function (statusValue) {
        const option = document.createElement("option");
        option.value = statusValue;
        option.textContent = statusValue;
        statusSelect.appendChild(option);
      });
      statusSelect.value = booking.bookingStatus || "Pending review";
      const reviewButton = document.createElement("button");
      reviewButton.type = "button";
      reviewButton.className = "button button-outline";
      reviewButton.dataset.adminAction = "review";
      reviewButton.dataset.bookingId = booking.id;
      reviewButton.textContent = booking.adminStatus === "reviewed" ? "Mark as new" : "Mark reviewed";
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "button button-danger";
      deleteButton.dataset.adminAction = "delete";
      deleteButton.dataset.bookingId = booking.id;
      deleteButton.textContent = "Delete request";
      actions.append(statusSelect, reviewButton, deleteButton);

      card.append(top, bookingStatusLabel, details, actions);
      adminList.appendChild(card);
    });
  }

  adminList.addEventListener("click", function (event) {
    const control = event.target.closest("button[data-admin-action]");
    if (!control) return;
    const id = control.dataset.bookingId;
    const bookings = readBookings();
    const target = bookings.find(function (item) { return item.id === id; });
    if (!target) return;

    if (control.dataset.adminAction === "review") {
      target.adminStatus = target.adminStatus === "reviewed" ? "new" : "reviewed";
    } else if (control.dataset.adminAction === "delete") {
      if (!window.confirm("Delete this demo request from this browser?")) return;
      const remaining = bookings.filter(function (item) { return item.id !== id; });
      localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(remaining));
      renderAdminDashboard();
      return;
    }
    localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings));
    renderAdminDashboard();
  });

  adminList.addEventListener("change", function (event) {
    const select = event.target.closest("select[data-admin-action=\"booking-status\"]");
    if (!select) return;
    const bookings = readBookings();
    const target = bookings.find(function (item) { return item.id === select.dataset.bookingId; });
    if (!target) return;
    target.bookingStatus = select.value;
    localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(bookings));
    renderAdminDashboard();
  });

  searchInput.addEventListener("input", renderAdminDashboard);
  filterInput.addEventListener("change", renderAdminDashboard);
  document.querySelector("#admin-refresh").addEventListener("click", renderAdminDashboard);
  renderAdminDashboard();
}


// Contact enquiry: prepare an email in the visitor's configured email application.
const contactForm = document.querySelector("#contact-enquiry-form");
if (contactForm) {
  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!contactForm.checkValidity()) { contactForm.reportValidity(); return; }
    const name = contactForm.querySelector("#contact-name").value.trim();
    const email = contactForm.querySelector("#contact-email").value.trim();
    const subject = contactForm.querySelector("#subject").value.trim() || "Website enquiry from " + name;
    const message = contactForm.querySelector("#message").value.trim();
    const body = "Name: " + name + "\nEmail: " + email + "\n\n" + message;
    const feedback = document.querySelector("#contact-feedback");
    if (feedback) feedback.textContent = "Opening your email application. If it does not open, email myresort@gmail.com directly.";
    window.location.href = "mailto:myresort@gmail.com?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });
}

// Reviews are a local demonstration only; they are not published or transmitted.
const reviewForm = document.querySelector("#resort-review-form");
if (reviewForm) {
  reviewForm.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!reviewForm.checkValidity()) { reviewForm.reportValidity(); return; }
    const key = "myResortDemoReviews";
    let reviews = [];
    try { reviews = JSON.parse(localStorage.getItem(key) || "[]"); if (!Array.isArray(reviews)) reviews = []; } catch (error) { reviews = []; }
    const review = {
      name: reviewForm.querySelector("#name").value.trim(),
      email: reviewForm.querySelector("#email").value.trim(),
      rating: Number(reviewForm.querySelector("#rating").value),
      message: reviewForm.querySelector("#message").value.trim(),
      createdAt: new Date().toISOString()
    };
    try {
      reviews.unshift(review);
      localStorage.setItem(key, JSON.stringify(reviews));
      const feedback = document.querySelector("#review-feedback");
      if (feedback) feedback.textContent = "Your demo review has been saved in this browser only. It has not been published or sent to My Resort.";
      reviewForm.reset();
    } catch (error) {
      const feedback = document.querySelector("#review-feedback");
      if (feedback) feedback.textContent = "This browser could not save the demo review. Please check browser storage settings.";
    }
  });
}

// Printable receipt: load the selected local demo request by query string or current session.
const receiptPanel = document.querySelector("#receipt-details");
if (receiptPanel) {
  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get("id") || sessionStorage.getItem(CURRENT_BOOKING_KEY);
  const booking = readBookings().find(function (item) { return item.id === requestedId; });
  if (!booking) {
    receiptPanel.innerHTML = '<h2>Receipt unavailable</h2><p>No matching demo booking request was found in this browser. Requests are stored locally and may have been cleared or created on another device.</p><a class="button" href="booking-history.html">Return to booking history</a>';
  } else {
    const values = {
      "receipt-reference": booking.id,
      "receipt-name": booking.name || "Not provided",
      "receipt-email": booking.email || "Not provided",
      "receipt-phone": booking.phone || "Not provided",
      "receipt-room": booking.room || "Not provided",
      "receipt-dates": formatDate(booking.checkin) + " – " + formatDate(booking.checkout),
      "receipt-guests": String(booking.guests || "—"),
      "receipt-nights": String(booking.nights || "—"),
      "receipt-rate": formatMoney(booking.rate || 0),
      "receipt-total": formatMoney(booking.total || 0),
      "receipt-status": booking.bookingStatus || "Pending review"
    };
    Object.keys(values).forEach(function (id) {
      const node = document.getElementById(id);
      if (node) node.textContent = values[id];
    });
    const message = document.querySelector("#receipt-message");
    if (message) message.textContent = "Created on " + new Date(booking.createdAt).toLocaleString("en-IN") + ". This is an estimated request summary only; it is not a confirmed reservation or payment receipt.";
    const printButton = document.querySelector("#print-receipt");
    if (printButton) printButton.addEventListener("click", function () { window.print(); });
  }
}


// Phase 13: FAQ search. Native details/summary keeps questions accessible without JS.
const faqSearch = document.querySelector("#faq-search");
if (faqSearch) {
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));
  const faqCategories = Array.from(document.querySelectorAll(".faq-category"));
  const clearFaqSearch = document.querySelector("#faq-clear-search");
  const faqSearchStatus = document.querySelector("#faq-search-status");
  const faqNoResults = document.querySelector("#faq-no-results");

  function filterFaqQuestions() {
    const query = faqSearch.value.trim().toLocaleLowerCase();
    let visibleQuestions = 0;

    faqItems.forEach(function (item) {
      const matches = !query || item.textContent.toLocaleLowerCase().includes(query);
      item.hidden = !matches;
      if (matches) visibleQuestions += 1;
      if (query && matches) item.open = true;
      if (query && !matches) item.open = false;
    });

    faqCategories.forEach(function (category) {
      const hasVisibleQuestion = category.querySelector(".faq-item:not([hidden])");
      category.hidden = !hasVisibleQuestion;
    });

    if (faqNoResults) faqNoResults.hidden = visibleQuestions > 0;
    if (faqSearchStatus) {
      faqSearchStatus.textContent = query
        ? visibleQuestions + (visibleQuestions === 1 ? " matching question found." : " matching questions found.")
        : "Showing all " + visibleQuestions + " help questions.";
    }
  }

  faqSearch.addEventListener("input", filterFaqQuestions);
  if (clearFaqSearch) {
    clearFaqSearch.addEventListener("click", function () {
      faqSearch.value = "";
      filterFaqQuestions();
      faqSearch.focus();
    });
  }
}
