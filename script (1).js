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

  [roomSelect, checkinInput, checkoutInput].forEach(function (field) {
    field.addEventListener("change", updateBookingEstimate);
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
      status: "Demo request — not confirmed"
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
      status.textContent = booking.status || "Demo request — not confirmed";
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
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "button button-outline history-delete";
      removeButton.textContent = "Delete this request";
      removeButton.dataset.bookingId = booking.id;
      card.append(heading, status, details, removeButton);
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
