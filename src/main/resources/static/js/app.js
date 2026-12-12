const API = "/api/v1/bus-bookings";
const $ = id => document.getElementById(id);
let toastInstance = null;
let confirmModalInstance = null;
let confirmCallback = null;
let selectedSeat = null;
let currentBookedSeats = new Set();

document.addEventListener("DOMContentLoaded", () => {
  if ($("bookingRows")) initializeDashboard();
  if ($("bookingForm")) initializeBookingPage();
  if ($("confirmModal")) confirmModalInstance = new bootstrap.Modal($("confirmModal"));
  if ($("confirmActionBtn")) $("confirmActionBtn").addEventListener("click", async () => {
    const callback = confirmCallback;
    confirmCallback = null;
    if (confirmModalInstance) confirmModalInstance.hide();
    if (callback) await callback();
  });
});

function todayLocal() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function showToast(message) {
  if (!$("appToast")) return;
  $("toastText").textContent = message;
  if (!toastInstance) toastInstance = new bootstrap.Toast($("appToast"), { delay: 3200 });
  toastInstance.show();
}
function showConfirmation(title, message, buttonText, callback, type = "danger") {
  if (!$("confirmModal") || !confirmModalInstance) {
    if (window.confirm(message)) callback();
    return;
  }
  $("confirmTitle").textContent = title;
  $("confirmMessage").textContent = message;
  $("confirmActionBtn").textContent = buttonText;
  $("confirmActionBtn").className = `btn ${type === "primary" ? "btn-primary" : "btn-danger"} px-4`;
  confirmCallback = callback;
  confirmModalInstance.show();
}
async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  if (response.status === 204) return null;
  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!response.ok) {
    const message = data && typeof data === "object"
      ? (data.detail || data.message || Object.values(data).join(" | "))
      : (data || `Request failed (${response.status})`);
    throw new Error(message);
  }
  return data;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[ch]));
}

/* DASHBOARD */
function initializeDashboard() {
  $("newBookingBtn").addEventListener("click", () => location.href = "add-booking.html");
  $("refreshBtn").addEventListener("click", loadBookings);
  $("allReportBtn").addEventListener("click", loadBookings);
  $("routeReportBtn").addEventListener("click", searchRoute);
  $("dateReportBtn").addEventListener("click", searchDate);
  $("passengerReportBtn").addEventListener("click", searchPassenger);
  $("bookingRows").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const id = button.dataset.id;
    if (button.dataset.action === "edit") {
      showConfirmation("Confirm Edit", `Open booking #${id} to edit its details?`, "Yes, Edit",
        () => location.href = `add-booking.html?id=${encodeURIComponent(id)}`, "primary");
    }
    if (button.dataset.action === "delete") {
      showConfirmation("Are you sure?", `Do you really want to delete booking #${id}?`, "Yes, Delete",
        () => cancelBooking(id));
    }
  });
  $("selectAll").addEventListener("change", event => {
    document.querySelectorAll(".booking-checkbox").forEach(cb => cb.checked = event.target.checked);
  });
  $("deleteSelectedBtn").addEventListener("click", deleteSelected);
  $("reportDate").value = todayLocal();
  loadBookings();
  const message = sessionStorage.getItem("bookingMessage");
  if (message) { showToast(message); sessionStorage.removeItem("bookingMessage"); }
}
async function loadBookings() {
  try {
    const data = await request(API);
    renderBookings(data);
    $("reportMessage").textContent = "Showing all bookings.";
  } catch (error) {
    $("bookingRows").innerHTML = `<tr><td colspan="9" class="empty-cell text-danger">${escapeHtml(error.message)}</td></tr>`;
  }
}
function renderBookings(bookings) {
  $("selectAll").checked = false;
  if (!Array.isArray(bookings) || bookings.length === 0) {
    $("bookingRows").innerHTML = `<tr><td colspan="9" class="empty-cell">No bookings found.</td></tr>`;
    $("recordCount").textContent = "0 bookings";
    return;
  }
  $("bookingRows").innerHTML = bookings.map(b => `
    <tr>
      <td><input type="checkbox" class="booking-checkbox" value="${b.bookingId}"></td>
      <td>${b.bookingId}</td><td>${escapeHtml(b.passengerName)}</td>
      <td>${escapeHtml(b.busNumber)}</td>
      <td>${escapeHtml(b.source)} → ${escapeHtml(b.destination)}</td>
      <td>${escapeHtml(b.travelDate)}</td><td>${b.seatNumber}</td>
      <td>₹${Number(b.ticketFare).toFixed(2)}</td>
      <td class="text-nowrap">
        <button class="btn btn-sm btn-outline-primary action-btn" data-action="edit" data-id="${b.bookingId}">Edit</button>
        <button class="btn btn-sm btn-outline-danger action-btn" data-action="delete" data-id="${b.bookingId}">Delete</button>
      </td>
    </tr>`).join("");
  $("recordCount").textContent = `${bookings.length} booking(s)`;
}
async function cancelBooking(id) {
  try { await request(`${API}/${id}`, { method: "DELETE" }); showToast("Booking deleted successfully."); await loadBookings(); }
  catch (error) { showToast(error.message); }
}
async function deleteSelected() {
  const selected = [...document.querySelectorAll(".booking-checkbox:checked")].map(cb => cb.value);
  if (!selected.length) { showToast("Please select at least one booking."); return; }
  showConfirmation("Delete selected bookings?", `Delete ${selected.length} selected booking(s)? This cannot be undone.`,
    "Yes, Delete", async () => {
      try {
        for (const id of selected) await request(`${API}/${id}`, { method: "DELETE" });
        showToast("Selected bookings deleted successfully.");
        await loadBookings();
      } catch (error) { showToast(error.message); }
    });
}
async function displayReport(url, label) {
  try {
    const data = await request(url);
    renderBookings(data);
    $("reportMessage").textContent = `${label}: ${data.length} booking(s) found.`;
  } catch (error) { $("reportMessage").textContent = error.message; showToast(error.message); }
}
function searchRoute() {
  const source = $("reportSource").value.trim(), dest = $("reportDest").value.trim();
  if (!source || !dest) return showToast("Enter both source and destination.");
  const params = new URLSearchParams({ source, dest });
  displayReport(`${API}/reports/route?${params}`, `Route ${source} to ${dest}`);
}
function searchDate() {
  const travelDate = $("reportDate").value;
  if (!travelDate) return showToast("Select a travel date.");
  displayReport(`${API}/reports/date?${new URLSearchParams({ travelDate })}`, `Travel date ${travelDate}`);
}
function searchPassenger() {
  const passengerName = $("reportPassenger").value.trim();
  if (!passengerName) return showToast("Enter a passenger name.");
  displayReport(`${API}/reports/passenger?${new URLSearchParams({ passengerName })}`, `Passenger ${passengerName}`);
}

/* ADD / EDIT BOOKING AND SEAT MAP */
function initializeBookingPage() {
  $("travelDate").min = todayLocal();
  $("travelDate").value = todayLocal();
  $("busChoices").addEventListener("click", event => {
    const card = event.target.closest(".bus-choice");
    if (!card) return;
    selectBus(card);
  });
  $("travelDate").addEventListener("change", refreshSeats);
  $("seatGrid").addEventListener("click", event => {
    const seat = event.target.closest(".seat");
    if (!seat || seat.disabled) return;
    selectedSeat = Number(seat.dataset.seat);
    $("seatNumber").value = selectedSeat;
    renderSeatGrid();
  });
  $("bookingForm").addEventListener("submit", saveBooking);
  $("resetBtn").addEventListener("click", resetBookingForm);
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  if (id) loadBookingForEdit(id);
  else {
    selectBus(document.querySelector(".bus-choice.active"));
    refreshSeats();
  }
}
function selectBus(card) {
  if (!card) return;
  document.querySelectorAll(".bus-choice").forEach(c => c.classList.toggle("active", c === card));
  $("busNumber").value = card.dataset.bus;
  $("source").value = card.dataset.source;
  $("destination").value = card.dataset.destination;
  $("ticketFare").value = card.dataset.fare;
  $("selectedBusLabel").textContent = card.dataset.bus;
  selectedSeat = $("seatNumber").value ? Number($("seatNumber").value) : null;
  refreshSeats();
}
async function refreshSeats() {
  if (!$("busNumber").value || !$("travelDate").value) return;
  const id = $("bookingId").value;
  const params = new URLSearchParams({
    busNumber: $("busNumber").value,
    travelDate: $("travelDate").value
  });
  if (id) params.set("excludeBookingId", id);
  try {
    const seats = await request(`${API}/seats?${params}`);
    currentBookedSeats = new Set(seats.map(Number));
    if (selectedSeat && currentBookedSeats.has(selectedSeat)) {
      selectedSeat = null;
      $("seatNumber").value = "";
    }
    renderSeatGrid();
  } catch (error) {
    currentBookedSeats = new Set();
    renderSeatGrid();
    setFormMessage(`Could not load seat availability: ${error.message}`, true);
  }
}
function renderSeatGrid() {
  if (!$("seatGrid")) return;
  $("seatGrid").innerHTML = Array.from({ length: 50 }, (_, i) => {
    const n = i + 1, booked = currentBookedSeats.has(n), selected = selectedSeat === n;
    const cls = booked ? "booked" : selected ? "selected" : "available";
    return `<button type="button" class="seat ${cls}" data-seat="${n}" ${booked ? "disabled" : ""} aria-label="Seat ${n}${booked ? " booked" : selected ? " selected" : " available"}">${n}</button>`;
  }).join("");
}
async function loadBookingForEdit(id) {
  try {
    const b = await request(`${API}/${id}`);
    $("bookingId").value = b.bookingId;
    $("passengerName").value = b.passengerName;
    $("travelDate").value = b.travelDate;
    $("busNumber").value = b.busNumber;
    $("source").value = b.source;
    $("destination").value = b.destination;
    $("seatNumber").value = b.seatNumber;
    $("ticketFare").value = b.ticketFare;
    selectedSeat = Number(b.seatNumber);
    const card = [...document.querySelectorAll(".bus-choice")].find(c => c.dataset.bus === b.busNumber);
    if (card) {
      document.querySelectorAll(".bus-choice").forEach(c => c.classList.toggle("active", c === card));
      $("selectedBusLabel").textContent = b.busNumber;
    } else {
      $("selectedBusLabel").textContent = b.busNumber;
    }
    $("formTitle").textContent = "Edit Booking";
    $("saveBtn").textContent = "Update Booking";
    await refreshSeats();
    setFormMessage("Edit the details and click Update Booking.", false);
  } catch (error) { setFormMessage(error.message, true); }
}
function setFormMessage(message, isError = true) {
  $("formMessage").textContent = message;
  $("formMessage").className = `form-message${isError ? "" : " success"}`;
}
async function saveBooking(event) {
  event.preventDefault();
  const passengerName = $("passengerName").value.trim();
  if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(passengerName)) {
    setFormMessage("Enter a valid passenger name using letters only.", true);
    $("passengerName").focus(); return;
  }
  if (!selectedSeat) { setFormMessage("Please select an available seat.", true); return; }
  const booking = {
    passengerName,
    busNumber: $("busNumber").value,
    source: $("source").value.trim(),
    destination: $("destination").value.trim(),
    travelDate: $("travelDate").value,
    seatNumber: selectedSeat,
    ticketFare: Number($("ticketFare").value)
  };
  const id = $("bookingId").value;
  try {
    await request(id ? `${API}/${id}` : API, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(booking)
    });
    sessionStorage.setItem("bookingMessage", id ? "Booking updated successfully." : "Booking saved successfully.");
    location.href = "index.html";
  } catch (error) { setFormMessage(error.message, true); await refreshSeats(); }
}
function resetBookingForm() {
  const id = $("bookingId").value;
  if (id) {
    showConfirmation("Reset changes?", "Discard your changes and return to a new booking form?", "Yes, Reset", () => location.href = "add-booking.html", "primary");
    return;
  }
  $("bookingForm").reset();
  $("travelDate").min = todayLocal();
  $("travelDate").value = todayLocal();
  selectedSeat = null;
  $("seatNumber").value = "";
  const first = document.querySelector(".bus-choice");
  selectBus(first);
  setFormMessage("");
}
