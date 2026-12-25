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
      if(!newName.trim() || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(newEmail.trim()) ||
         !isValidDateString(newCheckin) || !isValidDateString(newCheckout) ||
         newCheckin < today || newCheckout <= newCheckin) {
        window.alert("Please enter a guest name, valid email, and real dates from today onward. Check-out must be after check-in."); return;
      }
      const rates={"Small Room":3500,"Big Room":5000,"Large Room":7500};
      const nights=Math.round((new Date(newCheckout+"T00:00:00")-new Date(newCheckin+"T00:00:00"))/86400000);
      item.name=newName.trim(); item.email=newEmail.trim(); item.checkin=newCheckin; item.checkout=newCheckout; item.nights=nights;
      item.total=(rates[item.room]||Number(item.rate)||0)*nights; item.bookingStatus="Pending review"; item.status="Edited demo request — not confirmed";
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
    const body=["Name: "+(fields.get("name")||""),"Email: "+(fields.get("email")||""),"Message:",(fields.get("message")||"")].join("\n");
    const feedback=document.querySelector("#contact-feedback");
    if(feedback) feedback.textContent="Your email application will open with the enquiry prepared. Please review and send it there.";
    window.location.href="mailto:myresort@gmail.com?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body);
  });
}
