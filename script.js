// Phase 20: guarded browser storage helpers for private-browsing and quota errors.
function safeStorageGet(storage, key, fallback) {
  try { const value = storage.getItem(key); return value === null ? fallback : value; }
  catch (error) { return fallback; }
}
function safeStorageSet(storage, key, value) {
  try { storage.setItem(key, value); return true; } catch (error) { return false; }
}
function safeStorageRemove(storage, key) {
  try { storage.removeItem(key); return true; } catch (error) { return false; }
}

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
  menu.addEventListener("click", function (event) {
    if (event.target.closest("a")) setMenu(false);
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
    const saved = JSON.parse(safeStorageGet(localStorage, BOOKING_STORAGE_KEY, "[]"));
    return Array.isArray(saved) ? saved.filter(function (item) {
      return item && typeof item === "object" && !Array.isArray(item) && typeof item.id === "string";
    }) : [];
  } catch (error) {
    return [];
  }
}

function saveBookings(bookings) {
  return safeStorageSet(localStorage, BOOKING_STORAGE_KEY, JSON.stringify(bookings));
}

function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parts = value.split("-").map(Number);
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return date.getUTCFullYear() === parts[0] &&
    date.getUTCMonth() === parts[1] - 1 && date.getUTCDate() === parts[2];
}

function getLocalDateString() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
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
  const countInput = bookingForm.querySelector("#room-count");
  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const localToday = getLocalDateString();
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
      totalOutput.textContent = money.format(rate * nights * Number(countInput.value));
      messageOutput.textContent = "Estimate only. Final availability and charges must be confirmed by the resort.";
    } else {
      nightsOutput.textContent = "—";
      totalOutput.textContent = "₹0";
      messageOutput.textContent = "Choose a room and valid dates to calculate your estimate.";
    }
  }

  [roomSelect, countInput, checkinInput, checkoutInput].forEach(function (field) {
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
    if (!rate || nights < 1 || !isValidDateString(checkinInput.value) ||
        !isValidDateString(checkoutInput.value) || checkinInput.value < localToday) {
      checkoutInput.setCustomValidity("Enter valid dates from today onward, with check-out after check-in.");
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
      room: selectedRoom.textContent.split("—")[0].trim() + (countInput.value > 1 ? " × " + countInput.value : ""),
      checkin: checkinInput.value,
      checkout: checkoutInput.value,
      guests: Number(bookingForm.querySelector("#guests").value),
      requests: bookingForm.querySelector("#requests").value.trim(),
      rate: rate,
      nights: nights,
      total: rate * nights * Number(countInput.value),
      status: "Demo request — not confirmed",
      bookingStatus: "Pending review"
    };
    const bookings = readBookings();
    bookings.unshift(booking);
    try {
      if (!saveBookings(bookings) ||
          !safeStorageSet(sessionStorage, CURRENT_BOOKING_KEY, booking.id)) {
        throw new Error("Browser storage is unavailable");
      }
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
  const bookingId = safeStorageGet(sessionStorage, CURRENT_BOOKING_KEY, "");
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

// Booking history page: local demo editing, cancellation, deletion and receipts.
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
      status.textContent = "Status: " + (booking.bookingStatus || "Pending review") + " · " + (booking.status || "Demo request — not confirmed");
      const details = document.createElement("dl");
      [["Reference", booking.id],["Guest", booking.name],["Email", booking.email],["Stay", formatDate(booking.checkin) + " – " + formatDate(booking.checkout)],["Guests", String(booking.guests)],["Nights", String(booking.nights)],["Estimated total", formatMoney(booking.total)]].forEach(function(pair) {
        const wrapper=document.createElement("div"), term=document.createElement("dt"), value=document.createElement("dd");
        term.textContent=pair[0]; value.textContent=pair[1]; wrapper.append(term,value); details.appendChild(wrapper);
      });
      const actions=document.createElement("div"); actions.className="history-actions";
      [["Edit request","edit"],["Cancel request","cancel"],["View / print receipt","receipt"],["Delete","delete"]].forEach(function(item) {
        const button=document.createElement("button"); button.type="button"; button.className="button button-outline"; button.textContent=item[0]; button.dataset.action=item[1]; button.dataset.bookingId=booking.id; actions.appendChild(button);
      });
      card.append(heading,status,details,actions); historyList.appendChild(card);
    });
  }
  historyList.addEventListener("click",function(event) {
    const button=event.target.closest("button[data-booking-id]");
    if(!button) return;
    const id=button.dataset.bookingId, action=button.dataset.action;
    const bookings=readBookings(), index=bookings.findIndex(item=>item.id===id);
    if(index<0) return;
    const item=bookings[index];
    if(action==="receipt") { window.location.href="booking-receipt.html?id="+encodeURIComponent(id); return; }
    if(action==="delete") {
      if(!window.confirm("Permanently delete this demo request from this browser?")) return;
      bookings.splice(index,1);
    } else if(action==="cancel") {
      if(!window.confirm("Mark this local demo request as cancelled? This does not cancel a real reservation.")) return;
      item.bookingStatus="Cancelled"; item.status="Demo request cancelled locally";
    } else if(action==="edit") {
      const newName=window.prompt("Guest name:",item.name||"");
      if(newName===null) return;
      const newEmail=window.prompt("Guest email:",item.email||"");
      if(newEmail===null) return;
      const newCheckin=window.prompt("Check-in (YYYY-MM-DD):",item.checkin||"");
      if(newCheckin===null) return;
      const newCheckout=window.prompt("Check-out (YYYY-MM-DD):",item.checkout||"");
      if(newCheckout===null) return;
      const today = getLocalDateString();
      if(!newName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim()) ||
         !isValidDateString(newCheckin) || !isValidDateString(newCheckout) ||
         newCheckin < today || newCheckout <= newCheckin) {
        window.alert("Please enter a guest name, valid email, and real dates from today onward. Check-out must be after check-in."); return;
      }
      const rates={"Small Room":3500,"Big Room":5000,"Large Room":7500};
      const nights=Math.round((new Date(newCheckout+"T00:00:00")-new Date(newCheckin+"T00:00:00"))/86400000);
      item.name=newName.trim(); item.email=newEmail.trim(); item.checkin=newCheckin; item.checkout=newCheckout; item.nights=nights;
      item.total=(Number(item.rate)||rates[item.room.split(" ×")[0]]||0)*nights*(parseInt(item.room.split("×")[1],10)||1); item.bookingStatus="Pending review"; item.status="Edited demo request — not confirmed";
    }
    if (!saveBookings(bookings)) {
      window.alert("Could not save this change in browser storage. Your previous saved data is unchanged.");
      return;
    }
    renderBookingHistory();
  });
  if(clearButton) clearButton.addEventListener("click",function(){
    if(window.confirm("Delete all demo booking requests saved in this browser?")) { safeStorageRemove(localStorage, BOOKING_STORAGE_KEY); renderBookingHistory(); }
  });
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
      if (!saveBookings(remaining)) window.alert("Could not save this change in browser storage.");
      renderAdminDashboard();
      return;
    }
    if (!saveBookings(bookings)) window.alert("Could not save this change in browser storage.");
    renderAdminDashboard();
  });

  adminList.addEventListener("change", function (event) {
    const select = event.target.closest("select[data-admin-action=\"booking-status\"]");
    if (!select) return;
    const bookings = readBookings();
    const target = bookings.find(function (item) { return item.id === select.dataset.bookingId; });
    if (!target) return;
    target.bookingStatus = select.value;
    if (!saveBookings(bookings)) window.alert("Could not save this change in browser storage.");
    renderAdminDashboard();
  });

  searchInput.addEventListener("input", renderAdminDashboard);
  filterInput.addEventListener("change", renderAdminDashboard);
  document.querySelector("#admin-refresh").addEventListener("click", renderAdminDashboard);
  renderAdminDashboard();
}


// PHASE 14: local review collection (demo only; never presented as verified public reviews).
const REVIEW_STORAGE_KEY = "myResortDemoReviews";
const reviewForm = document.querySelector("#resort-review-form") || document.querySelector('form[action="#"][method="post"]');
if (reviewForm && document.querySelector("#rating") && document.querySelector("#message")) {
  reviewForm.id = "resort-review-form";
  reviewForm.addEventListener("submit", function(event) {
    event.preventDefault();
    if (!reviewForm.reportValidity()) return;
    let reviews=[];
    try { reviews=JSON.parse(safeStorageGet(localStorage, REVIEW_STORAGE_KEY, "[]")); if(!Array.isArray(reviews)) reviews=[]; } catch(error) { reviews=[]; }
    const entry={name:document.querySelector("#name").value.trim(),rating:Number(document.querySelector("#rating").value),message:document.querySelector("#message").value.trim(),date:new Date().toISOString()};
    reviews.unshift(entry);
    if (!safeStorageSet(localStorage, REVIEW_STORAGE_KEY, JSON.stringify(reviews.slice(0,30)))) {
      const feedback=document.querySelector("#review-feedback");
      if(feedback) feedback.textContent="Your browser could not save this demo review. Enable browser storage and try again.";
      return;
    }
    let feedback=document.querySelector("#review-feedback");
    if(!feedback) { feedback=document.createElement("p"); feedback.id="review-feedback"; feedback.setAttribute("role","status"); reviewForm.appendChild(feedback); }
    feedback.textContent="Thank you. Your sample review has been saved in this browser only; it has not been published or sent to the resort.";
    reviewForm.reset();
    renderLocalReviews();
  });
}
function renderLocalReviews() {
  const host=document.querySelector("#local-review-list");
  if(!host) return;
  let items=[]; try { items=JSON.parse(safeStorageGet(localStorage, REVIEW_STORAGE_KEY, "[]")); } catch(error) { items=[]; }
  host.textContent="";
  items.forEach(function(item) {
    const card=document.createElement("article"); card.className="review-card local-review-card";
    const title=document.createElement("h3"); title.textContent=item.name+" · "+("★".repeat(Math.max(1,Math.min(5,item.rating))));
    const message=document.createElement("p"); message.textContent=item.message;
    const note=document.createElement("small"); note.textContent="Local demo review · "+new Date(item.date).toLocaleDateString();
    card.append(title,message,note); host.appendChild(card);
  });
}
renderLocalReviews();

// PHASE 14: accessible image lightbox for gallery photos.
const galleryImages=Array.from(document.querySelectorAll("main .cards img, main .gallery-grid img"));
if(galleryImages.length) {
  const lightbox=document.createElement("div"); lightbox.className="gallery-lightbox"; lightbox.hidden=true;
  lightbox.innerHTML='<div class="lightbox-dialog" role="dialog" aria-modal="true" aria-label="Gallery image"><button type="button" class="lightbox-close" aria-label="Close image">×</button><img alt=""><p></p></div>';
  document.body.appendChild(lightbox);
  const lightboxImage=lightbox.querySelector("img"), lightboxCaption=lightbox.querySelector("p"), closeButton=lightbox.querySelector("button");
  let previouslyFocused = null;
  function closeLightbox(){
    lightbox.hidden=true;
    document.body.classList.remove("lightbox-open");
    if(previouslyFocused && typeof previouslyFocused.focus === "function") previouslyFocused.focus();
  }
  galleryImages.forEach(function(img){
    img.tabIndex=0; img.setAttribute("role","button"); img.setAttribute("aria-label","Open larger image: "+(img.alt||"Resort gallery image"));
    function openImage(){
      previouslyFocused=document.activeElement;
      lightboxImage.src=img.currentSrc||img.src;
      lightboxImage.alt=img.alt;
      lightboxCaption.textContent=img.alt||"My Resort gallery";
      lightbox.hidden=false;
      document.body.classList.add("lightbox-open");
      closeButton.focus();
    }
    img.addEventListener("click",openImage); img.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();openImage();}});
  });
  closeButton.addEventListener("click",closeLightbox);
  lightbox.addEventListener("click",function(e){if(e.target===lightbox)closeLightbox();});
  lightbox.addEventListener("keydown",function(e){
    if(e.key!=="Tab") return;
    const focusable=Array.from(lightbox.querySelectorAll("button,[href],input,select,textarea,[tabindex]:not([tabindex='-1'])")).filter(el=>!el.disabled);
    if(!focusable.length) return;
    const first=focusable[0], last=focusable[focusable.length-1];
    if(e.shiftKey && document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!lightbox.hidden)closeLightbox();});
}

// PHASE 13/14: FAQ filtering.
const faqSearch=document.querySelector("#faq-search");
if(faqSearch) {
  const questions=Array.from(document.querySelectorAll(".faq-item"));
  const status=document.querySelector("#faq-search-status");
  faqSearch.addEventListener("input",function(){
    const q=faqSearch.value.trim().toLowerCase(); let count=0;
    questions.forEach(function(item){const match=!q||item.textContent.toLowerCase().includes(q);item.hidden=!match;if(match)count++;});
    if(status)status.textContent=q?count+" matching questions found.":"Showing all questions.";
  });
}

// PHASE 13/14: printable booking receipt, selected by ?id= or latest local request.
const receiptDetails=document.querySelector("#receipt-details");
if(receiptDetails) {
  const params=new URLSearchParams(window.location.search), requested=params.get("id");
  const bookings=readBookings(); const booking=bookings.find(item=>item.id===requested)||(requested?null:bookings.find(item=>item.id===safeStorageGet(sessionStorage, CURRENT_BOOKING_KEY, "")))||bookings[0];
  if(!booking) {
    receiptDetails.textContent="No saved demo booking request was found in this browser.";
  } else {
    [["Reference",booking.id],["Guest",booking.name],["Email",booking.email],["Phone",booking.phone],["Room",booking.room],["Stay",formatDate(booking.checkin)+" – "+formatDate(booking.checkout)],["Guests",booking.guests],["Nights",booking.nights],["Rate per night",formatMoney(booking.rate)],["Estimated total",formatMoney(booking.total)],["Status",booking.bookingStatus||"Pending review"]].forEach(function(pair){
      const row=document.createElement("div"),term=document.createElement("dt"),value=document.createElement("dd");term.textContent=pair[0];value.textContent=pair[1]??"—";row.append(term,value);receiptDetails.appendChild(row);
    });
  }
  const printButton=document.querySelector("#print-receipt"); if(printButton)printButton.addEventListener("click",function(){window.print();});
}

// PHASE 14: gentle scroll reveal, disabled for reduced-motion preferences.
if("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealTargets=document.querySelectorAll("main section, .room-card, .facility-card, .review-card, .history-card");
  revealTargets.forEach(function(el){el.classList.add("reveal-ready");});
  const observer=new IntersectionObserver(function(entries){
    entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add("is-visible");observer.unobserve(entry.target);}});
  },{threshold:0.08});
  revealTargets.forEach(function(el){observer.observe(el);});
}


// PHASE 14: contact enquiry mailto handoff (no backend or automatic email sending).
const contactForm=document.querySelector("#contact-enquiry-form");
if(contactForm) {
  contactForm.addEventListener("submit",function(event) {
    event.preventDefault();
    if(!contactForm.reportValidity()) return;
    const fields=new FormData(contactForm);
    const subject=fields.get("subject")||"My Resort enquiry";
    const body=["Name: "+(fields.get("name")||""),"Email: "+(fields.get("email")||""),"Phone: "+(fields.get("phone")||"Not given"),"Message:",(fields.get("message")||"")].join("\n");
    const feedback=document.querySelector("#contact-feedback");
    if(feedback) feedback.textContent="Your email application will open with the enquiry prepared. Please review and send it there.";
    window.location.href="mailto:myresort@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
  });
}

// Room and gallery filters, price sorting, and the "More" menu.
function setupFilter(attr, items, keyOf) {
  const buttons = document.querySelectorAll("[data-" + attr + "]");
  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      const choice = button.getAttribute("data-" + attr);
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === button)); });
      items.forEach(function (item) { item.hidden = choice !== "all" && keyOf(item) !== choice; });
    });
  });
}
const roomCards = Array.from(document.querySelectorAll(".room-detail-card"));
setupFilter("room", roomCards, function (card) {
  return card.querySelector("h3").textContent.trim().split(" ")[0].toLowerCase();
});
setupFilter("photo", Array.from(document.querySelectorAll("main .cards > .room-card")), function (card) {
  const alt = card.querySelector("img").alt.toLowerCase();
  if (alt.includes("pool")) return "pool";
  return /bedroom|lounge/.test(alt) ? "room" : "property";
});
const roomSort = document.querySelector("#room-sort");
if (roomSort) {
  roomSort.addEventListener("change", function () {
    const price = function (card) { return Number(card.querySelector(".card-bottom strong").firstChild.textContent.replace(/\D/g, "")); };
    const sorted = roomCards.slice();
    if (roomSort.value) sorted.sort(function (a, b) { return (price(a) - price(b)) * (roomSort.value === "asc" ? 1 : -1); });
    sorted.forEach(function (card) { card.parentElement.appendChild(card); });
  });
}
const moreMenu = document.querySelector(".nav-more");
if (moreMenu) {
  document.addEventListener("click", function (e) { if (!moreMenu.contains(e.target)) moreMenu.open = false; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") moreMenu.open = false; });
}

// Previous and next buttons for the image viewer.
const viewer = document.querySelector(".gallery-lightbox");
if (viewer) {
  const picture = viewer.querySelector("img");
  let current = 0;
  galleryImages.forEach(function (img, i) {
    img.addEventListener("click", function () { current = i; });
    img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") current = i; });
  });
  const step = function (direction) {
    const shown = galleryImages.filter(function (img) { return !img.closest("[hidden]"); });
    const at = shown.indexOf(galleryImages[current]);
    const next = shown[(at + direction + shown.length) % shown.length];
    current = galleryImages.indexOf(next);
    picture.src = next.src; picture.alt = next.alt;
    viewer.querySelector("p").textContent = next.alt;
  };
  [["prev", "‹", "Previous image", -1], ["next", "›", "Next image", 1]].forEach(function (item) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "lightbox-arrow " + item[0];
    button.textContent = item[1]; button.setAttribute("aria-label", item[2]);
    button.addEventListener("click", function () { step(item[3]); });
    viewer.querySelector(".lightbox-dialog").appendChild(button);
  });
  document.addEventListener("keydown", function (e) {
    if (viewer.hidden) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
}

// Room details popup, built from the room card.
if (roomCards.length && window.HTMLDialogElement) {
  const dialog = document.createElement("dialog");
  dialog.className = "room-dialog";
  document.body.appendChild(dialog);
  dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
  roomCards.forEach(function (card) {
    const link = card.querySelector(".room-details-link");
    link.addEventListener("click", function (e) {
      e.preventDefault();
      const close = document.createElement("button");
      close.type = "button"; close.className = "room-dialog-close"; close.textContent = "Close";
      close.addEventListener("click", function () { dialog.close(); });
      const image = card.querySelector("img").cloneNode();
      ["tabindex", "role", "aria-label"].forEach(function (a) { image.removeAttribute(a); });
      const body = card.querySelector(".card-body").cloneNode(true);
      const full = body.querySelector(".room-details-link");
      full.textContent = "Open full page";
      dialog.setAttribute("aria-label", card.querySelector("h3").textContent);
      dialog.replaceChildren(close, image, body);
      dialog.showModal();
    });
  });
}

// Pre-fill the booking form from the homepage search.
if (bookingForm) {
  const query = new URLSearchParams(window.location.search);
  ["checkin", "checkout", "guests"].forEach(function (name) {
    if (query.get(name)) bookingForm.elements[name].value = query.get(name);
  });
  bookingForm.elements.checkin.dispatchEvent(new Event("change"));
}
const quickSearch = document.querySelector(".quick-search");
if (quickSearch) {
  const arrive = quickSearch.elements.checkin, leave = quickSearch.elements.checkout;
  arrive.min = leave.min = getLocalDateString();
  const checkDates = function () {
    leave.setCustomValidity(leave.value && leave.value <= arrive.value ? "Check-out must be after check-in." : "");
  };
  arrive.addEventListener("change", checkDates);
  leave.addEventListener("change", checkDates);
}

// Review slider.
document.querySelectorAll("[data-slide]").forEach(function (button) {
  const list = document.querySelector("#local-review-list");
  button.parentElement.hidden = list.children.length < 2;
  button.addEventListener("click", function () {
    list.scrollBy({ left: Number(button.dataset.slide) * list.clientWidth, behavior: "smooth" });
  });
});

// Scroll reveal, skipped when the visitor prefers reduced motion.
if (window.IntersectionObserver && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const watcher = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add("shown"); watcher.unobserve(entry.target); }
    });
  });
  document.querySelectorAll("main > section + section").forEach(function (section) {
    section.classList.add("reveal"); watcher.observe(section);
  });
}

// Floating call, booking and back-to-top buttons.
const floating = document.createElement("div");
floating.className = "floating-actions";
floating.innerHTML = '<button type="button" hidden>Top</button><a href="tel:+911234567890">Call</a><a href="booking.html">Book</a>';
document.body.appendChild(floating);
const topButton = floating.querySelector("button");
topButton.addEventListener("click", function () { window.scrollTo({ top: 0 }); });
window.addEventListener("scroll", function () { topButton.hidden = window.scrollY < 600; }, { passive: true });

// Welcome note: once per visit, on the homepage only.
if (quickSearch && !safeStorageGet(sessionStorage, "myResortWelcomed", "")) {
  const note = document.createElement("aside");
  note.className = "welcome-note";
  note.innerHTML = '<p>Welcome to My Resort.</p><a href="rooms.html">See rooms and prices</a><button type="button">Dismiss</button>';
  setTimeout(function () { document.body.appendChild(note); safeStorageSet(sessionStorage, "myResortWelcomed", "yes"); }, 4000);
  note.querySelector("button").addEventListener("click", function () { note.remove(); });
}

// Header gets compact after scrolling.
const siteHeader = document.querySelector(".site-header");
if (siteHeader) window.addEventListener("scroll", function () {
  siteHeader.classList.toggle("scrolled", window.scrollY > 40);
}, { passive: true });

// Homepage hero image cross-fade.
const hero = document.querySelector(".home-hero");
if (hero && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const slides = ["1571896349842-33c89424de2d", "1540541338287-41700207dee6", "1566073771259-6a8506099945"].map(function (id) {
    const slide = document.createElement("div");
    slide.className = "hero-slide";
    const url = "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=1800&q=80";
    const test = new Image();
    test.onload = function () {
      slide.style.backgroundImage = "linear-gradient(90deg,rgba(5,28,49,.88),rgba(5,28,49,.5) 50%,rgba(5,28,49,.15)),url('" + url + "')";
      slide.dataset.ready = "yes";
    };
    test.src = url;
    hero.prepend(slide);
    return slide;
  });
  let shownSlide = -1;
  setInterval(function () {
    const ready = slides.filter(function (s) { return s.dataset.ready; });
    if (!ready.length) return;
    shownSlide = (shownSlide + 1) % ready.length;
    slides.forEach(function (s) { s.classList.toggle("on", s === ready[shownSlide]); });
  }, 6000);
}

// Booking: preselect the room and check guest capacity.
if (bookingForm) {
  const fields = bookingForm.elements;
  const capacity = { small: 2, big: 2, large: 4 };
  function checkCapacity() {
    const max = capacity[fields.room.value] * Number(fields.roomCount.value);
    fields.guests.setCustomValidity(max && Number(fields.guests.value) > max ?
      "This selection sleeps up to " + max + " guests. Add a room or choose a larger one." : "");
    if (fields.guests.validationMessage) fields.guests.reportValidity();
  }
  [fields.room, fields.roomCount, fields.guests].forEach(function (field) {
    field.addEventListener("change", checkCapacity);
  });
  const chosen = new URLSearchParams(window.location.search).get("room");
  if (capacity[chosen]) {
    fields.room.value = chosen;
    fields.room.dispatchEvent(new Event("change"));
  }
}

// Swipe between photos in the image viewer.
if (viewer) {
  let startX = 0;
  viewer.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
  viewer.addEventListener("touchend", function (e) {
    const moved = e.changedTouches[0].clientX - startX;
    if (Math.abs(moved) > 50) viewer.querySelector(moved < 0 ? ".lightbox-arrow.next" : ".lightbox-arrow.prev").click();
  });
}

// Newsletter: no server, so it prepares an email for the visitor to send.
const footerColumns = document.querySelector(".footer-container");
if (footerColumns) {
  const signup = document.createElement("form");
  signup.className = "footer-box newsletter";
  signup.innerHTML = '<h3>Newsletter</h3><label for="news-email">Email address</label><input id="news-email" type="email" required><button class="button" type="submit">Subscribe by email</button><p role="status"></p>';
  signup.addEventListener("submit", function (event) {
    event.preventDefault();
    signup.querySelector("p").textContent = "Send the prepared email to finish. Nothing is sent from this website.";
    window.location.href = "mailto:myresort@gmail.com?subject=Newsletter%20request&body=" +
      encodeURIComponent("Please add " + signup.querySelector("input").value + " to the newsletter.");
  });
  footerColumns.appendChild(signup);
}

// Booking: let the guest check the summary before the demo request is saved.
if (bookingForm && window.HTMLDialogElement) {
  const confirmDialog = document.createElement("dialog");
  confirmDialog.className = "confirm-dialog";
  confirmDialog.setAttribute("aria-label", "Check your booking request");
  confirmDialog.innerHTML = '<h2>Check your request</h2><p></p><p>This is a demo. No room is reserved and no payment is taken.</p><button class="button" type="button">Save request</button><button type="button">Go back</button>';
  document.body.appendChild(confirmDialog);
  const actions = confirmDialog.querySelectorAll("button");
  let approved = false;
  bookingForm.addEventListener("submit", function (event) {
    if (approved || !bookingForm.checkValidity()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const fields = bookingForm.elements;
    confirmDialog.querySelector("p").textContent = fields.room.options[fields.room.selectedIndex].text +
      " × " + fields.roomCount.value + ", " + formatDate(fields.checkin.value) + " to " + formatDate(fields.checkout.value) +
      ". Estimated total: " + document.querySelector("#summary-total").textContent;
    confirmDialog.showModal();
  }, true);
  actions[0].addEventListener("click", function () {
    approved = true;
    confirmDialog.close();
    bookingForm.requestSubmit();
    approved = false;
  });
  actions[1].addEventListener("click", function () { confirmDialog.close(); });
}
