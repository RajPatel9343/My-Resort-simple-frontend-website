// Mobile navigation menu
const menuButton = document.querySelector(".nav-toggle");
const menu = document.querySelector("#main-nav");

if (menuButton && menu) {
  // lets the CSS know it is safe to hide the menu on small screens
  document.documentElement.classList.add("js");

  function setMenu(isOpen) {
    menu.classList.toggle("open", isOpen);
    menuButton.setAttribute("aria-expanded", isOpen);
  }

  menuButton.addEventListener("click", function () {
    setMenu(!menu.classList.contains("open"));
  });

  // close the menu with the Escape key
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      menuButton.focus();
    }
  });
}


// Booking estimate and client-side demo request validation
const bookingForm = document.querySelector("#resort-booking-form");

if (bookingForm) {
  const roomSelect = bookingForm.querySelector("#room");
  const checkinInput = bookingForm.querySelector("#checkin");
  const checkoutInput = bookingForm.querySelector("#checkout");
  const rateOutput = bookingForm.querySelector("#summary-rate");
  const nightsOutput = bookingForm.querySelector("#summary-nights");
  const totalOutput = bookingForm.querySelector("#summary-total");
  const messageOutput = bookingForm.querySelector("#summary-message");
  const feedbackOutput = bookingForm.querySelector("#booking-feedback");
  const money = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0
  });

  // Prevent selecting a date in the past, using the visitor's local date.
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString().split("T")[0];
  checkinInput.min = localToday;
  checkoutInput.min = localToday;

  function updateBookingEstimate() {
    const selectedRoom = roomSelect.options[roomSelect.selectedIndex];
    const rate = Number(selectedRoom.dataset.price || 0);
    const checkin = checkinInput.value;
    const checkout = checkoutInput.value;

    if (rate) {
      rateOutput.textContent = money.format(rate) + " / night";
    } else {
      rateOutput.textContent = "Select a room";
    }

    if (checkin) {
      checkoutInput.min = checkin > localToday ? checkin : localToday;
      if (checkout && checkout <= checkin) {
        checkoutInput.setCustomValidity("Check-out must be after check-in.");
      } else {
        checkoutInput.setCustomValidity("");
      }
    } else {
      checkoutInput.setCustomValidity("");
    }

    if (rate && checkin && checkout && checkout > checkin) {
      const start = new Date(checkin + "T00:00:00");
      const end = new Date(checkout + "T00:00:00");
      const nights = Math.round((end - start) / 86400000);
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
    feedbackOutput.textContent = "";
    updateBookingEstimate();

    if (!bookingForm.checkValidity()) {
      bookingForm.reportValidity();
      return;
    }

    const selectedRoom = roomSelect.options[roomSelect.selectedIndex];
    const start = new Date(checkinInput.value + "T00:00:00");
    const end = new Date(checkoutInput.value + "T00:00:00");
    const nights = Math.round((end - start) / 86400000);
    if (nights < 1) {
      checkoutInput.setCustomValidity("Check-out must be at least one day after check-in.");
      checkoutInput.reportValidity();
      return;
    }

    feedbackOutput.textContent = "Your demo booking request is ready. No reservation has been sent or confirmed. Please contact myresort@gmail.com or +91 12345 67890 to enquire about availability.";
    feedbackOutput.classList.add("is-visible");
  });

  updateBookingEstimate();
}
