const roleViews = {
  Administrator: ["dashboard", "vehicule", "catalog", "clienti", "inchirieri", "istoric", "rapoarte", "mesaje"],
  Angajat: ["dashboard", "clienti", "inchirieri", "istoric", "mesaje"],
  Manager: ["dashboard", "vehicule", "inchirieri", "istoric", "rapoarte", "mesaje"],
  Client: ["dashboard", "vehicule", "inchirieri", "reviews", "contact"]
};

const labels = {
  dashboard: "Dashboard",
  vehicule: "Vehicule",
  catalog: "Marci / Tipuri / Clase",
  clienti: "Clienti",
  inchirieri: "Inchirieri",
  istoric: "Istoric modificari",
  rapoarte: "Rapoarte",
  reviews: "Reviews",
  contact: "Contact",
  mesaje: "Mesaje"
};

const state = {
  token: sessionStorage.getItem("rentflow-token"),
  user: null,
  dashboard: null,
  brands: [],
  types: [],
  classes: [],
  vehicles: [],
  clients: [],
  rentals: [],
  history: [],
  reports: null,
  reviews: [],
  messages: [],
  clientProfile: null,
  currentView: "dashboard",
  editingVehicleId: null,
  editingClientId: null,
  editingCatalog: null,
  editingRentalId: null,
  selectedRentalVehicleId: null
};

const els = {
  nav: document.querySelector("#nav"),
  authPanel: document.querySelector("#authPanel"),
  dashboardGrid: document.querySelector("#dashboardGrid"),
  dashboardPanels: document.querySelector("#dashboardPanels"),
  sessionCard: document.querySelector("#sessionCard"),
  roleBadge: document.querySelector("#roleBadge"),
  heroSubtitle: document.querySelector("#heroSubtitle"),
  toast: document.querySelector("#toast"),
  vehicleForm: document.querySelector("#vehicleForm"),
  vehiclesTable: document.querySelector("#vehiclesTable"),
  vehicleSearch: document.querySelector("#vehicleSearch"),
  vehicleStatusFilter: document.querySelector("#vehicleStatusFilter"),
  catalogCards: document.querySelector("#catalogCards"),
  clientForm: document.querySelector("#clientForm"),
  clientsTable: document.querySelector("#clientsTable"),
  rentalForm: document.querySelector("#rentalForm"),
  rentalsTable: document.querySelector("#rentalsTable"),
  rentalHints: document.querySelector("#rentalHints"),
  historyTable: document.querySelector("#historyTable"),
  reportsGrid: document.querySelector("#reportsGrid"),
  reviewForm: document.querySelector("#reviewForm"),
  reviewsList: document.querySelector("#reviewsList"),
  messageForm: document.querySelector("#messageForm"),
  companyDetails: document.querySelector("#companyDetails"),
  messagesList: document.querySelector("#messagesList")
};

document.querySelector("#loginForm").addEventListener("submit", handleLogin);
document.querySelector("#registerForm").addEventListener("submit", handleRegister);
document.querySelector("#logoutButton").addEventListener("click", handleLogout);
document.querySelector('#registerForm select[name="role"]').addEventListener("change", toggleRegisterClientFields);
document.querySelectorAll("[data-auth-tab]").forEach((button) => {
  button.addEventListener("click", () => switchAuthTab(button.dataset.authTab));
});
els.vehicleSearch.addEventListener("input", loadVehicles);
els.vehicleStatusFilter.addEventListener("change", loadVehicles);

init();

async function init() {
  if (!state.token) {
    renderLoggedOut();
    return;
  }

  try {
    await loadBootstrap();
  } catch (error) {
    sessionStorage.removeItem("rentflow-token");
    state.token = null;
    renderLoggedOut();
    showToast(error.message);
  }
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "A aparut o eroare.");
  }

  return data;
}

async function loadBootstrap() {
  const data = await api("/api/bootstrap");
  state.user = data.user;
  state.dashboard = data.dashboard;
  state.brands = data.brands;
  state.types = data.types;
  state.classes = data.classes;
  state.vehicles = data.vehicles;
  state.clients = data.clients;
  state.clientProfile = state.user.role === "Client" ? state.clients[0] || null : null;
  state.rentals = data.rentals;
  state.history = data.history;
  state.reports = data.reports;
  state.reviews = data.reviews || [];
  state.messages = data.messages || [];

  if (!roleViews[state.user.role].includes(state.currentView)) {
    state.currentView = roleViews[state.user.role][0];
  }

  renderApp();
}

function renderLoggedOut() {
  state.user = null;
  state.currentView = "dashboard";
  els.authPanel.classList.remove("hidden");
  document.querySelectorAll("[data-view]").forEach((section) => section.classList.add("hidden"));
  els.nav.innerHTML = "";
  els.sessionCard.innerHTML = `
    <span class="muted">Sesiune</span>
    <h3>Neautentificat</h3>
    <p class="muted">Introdu datele de autentificare pentru a accesa aplicatia.</p>
  `;
  els.roleBadge.textContent = "Vizitator";
  els.heroSubtitle.textContent = "Autentifica-te pentru a administra flota, clientii, inchirierile si rapoartele sistemului.";
  switchAuthTab("login");
}

function renderApp() {
  els.authPanel.classList.add("hidden");
  document.querySelectorAll("[data-view]").forEach((section) => {
    section.classList.toggle("hidden", section.dataset.view !== state.currentView);
  });
  renderSession();
  renderNav();
  renderDashboard();
  renderDashboardPanels();
  renderVehicleForm();
  renderVehicles();
  renderCatalog();
  renderClientForm();
  renderClients();
  renderRentalForm();
  renderRentals();
  renderRentalHints();
  renderHistory();
  renderReports();
  renderReviews();
  renderContact();
  renderMessages();
}

async function handleLogin(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        username: String(formData.get("username")).trim(),
        password: String(formData.get("password")).trim()
      })
    });
    state.token = data.token;
    sessionStorage.setItem("rentflow-token", data.token);
    await loadBootstrap();
    showToast(`Bun venit, ${data.user.username}.`);
  } catch (error) {
    showToast(error.message);
  }
}

async function handleRegister(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const password = String(formData.get("password")).trim();
  const confirmPassword = String(formData.get("confirmPassword")).trim();

  if (password.length < 6) {
    showToast("Parola trebuie sa aiba cel putin 6 caractere.");
    return;
  }

  if (password !== confirmPassword) {
    showToast("Parolele nu coincid.");
    return;
  }

  try {
    await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        username: String(formData.get("username")).trim(),
        password,
        role: String(formData.get("role")).trim(),
        firstName: String(formData.get("firstName") || "").trim(),
        lastName: String(formData.get("lastName") || "").trim(),
        address: String(formData.get("address") || "").trim(),
        email: String(formData.get("email") || "").trim(),
        phone: String(formData.get("phone") || "").trim()
      })
    });
    event.currentTarget.reset();
    switchAuthTab("login");
    showToast("Cont creat cu succes. Te poti autentifica.");
  } catch (error) {
    showToast(error.message);
  }
}

async function handleLogout() {
  try {
    await api("/api/auth/logout", { method: "POST" });
  } catch (error) {
    console.error(error);
  }
  sessionStorage.removeItem("rentflow-token");
  state.token = null;
  state.user = null;
  renderLoggedOut();
}

function renderSession() {
  const sessionSubtitle = state.user.role === "Client" && state.clientProfile
    ? `${state.clientProfile.firstName} ${state.clientProfile.lastName}`
    : state.user.role;
  els.sessionCard.innerHTML = `
    <span class="muted">Utilizator activ</span>
    <h3>${state.user.username}</h3>
    <span class="role-pill">${sessionSubtitle}</span>
  `;
  els.roleBadge.textContent = state.user.role;
  els.heroSubtitle.textContent = state.user.role === "Client"
    ? "Consulta vehiculele, vezi pana cand sunt rezervate si programeaza direct o rezervare din contul tau."
    : "Fluxurile operationale valideaza automat disponibilitatea vehiculelor, clientii restrictionati si istoricul modificarilor.";
}

function renderNav() {
  els.nav.innerHTML = roleViews[state.user.role]
    .map((view) => `<button class="${view === state.currentView ? "active" : ""}" data-view-button="${view}">${labels[view]}</button>`)
    .join("");
  els.nav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.currentView = button.dataset.viewButton;
      renderApp();
    });
  });
}

function renderDashboard() {
  if (!state.dashboard) {
    els.dashboardGrid.innerHTML = "";
    return;
  }

  const metrics = state.user.role === "Client"
    ? [
      ["Vehicule disponibile", state.dashboard.vehicles.disponibile],
      ["Inchirierile mele", state.dashboard.rentals.total],
      ["Cost total", `${state.dashboard.rentals.revenue} lei`],
      ["Status cont", state.clientProfile?.blocked ? "Restrictionat" : "Activ"]
    ]
    : [
      ["Vehicule", state.dashboard.vehicles.total],
      ["Disponibile", state.dashboard.vehicles.disponibile],
      ["Inchiriate", state.dashboard.vehicles.inchiriate],
      ["Clienti", state.dashboard.clients.total],
      ["Clienti nedoriti", state.dashboard.clients.nedoriti],
      ["Venit total", `${state.dashboard.rentals.revenue} lei`]
    ];

  els.dashboardGrid.innerHTML = metrics.map(([label, value]) => `
    <article class="metric-card">
      <span>${label}</span>
      <strong>${value}</strong>
    </article>
  `).join("");
}

function renderDashboardPanels() {
  const latestRentals = state.rentals.slice(0, 5).map((rental) => `
    <li><strong>${rental.clientName}</strong> - ${rental.vehiclePlate} - ${rental.totalCost} lei</li>
  `).join("");
  const alerts = state.user.role === "Client"
    ? [
      state.clientProfile?.blocked ? "Contul este restrictionat pentru inchirieri noi." : "Contul este activ pentru inchirieri noi.",
      `${state.vehicles.filter((vehicle) => vehicle.availabilityStatus === "Disponibil").length} vehicule sunt disponibile acum.`,
      `${state.rentals.length} inchirieri sunt asociate contului tau.`
    ]
    : [
      `${state.clients.filter((client) => client.blocked).length} clienti sunt in lista neagra.`,
      `${state.vehicles.filter((vehicle) => vehicle.status === "Inchiriat").length} vehicule sunt inchiriate acum.`,
      `${state.history.length} modificari sunt inregistrate in jurnal.`
    ];

  els.dashboardPanels.innerHTML = `
    <div class="note-card">
      <h4>Ultimele inchirieri</h4>
      <ul>${latestRentals || "<li>Nu exista inchirieri inregistrate.</li>"}</ul>
    </div>
    <div class="note-card">
      <h4>Reguli active</h4>
      <ul>${alerts.map((item) => `<li>${item}</li>`).join("")}</ul>
    </div>
  `;
}

function renderVehicleForm() {
  const canEdit = state.user.role === "Administrator";
  if (state.user.role === "Client") {
    els.vehicleForm.innerHTML = `
      <div class="note-card">
        <h4>Informatii vehicule</h4>
        <p class="muted">Din contul de client poti consulta toate masinile, vezi pana cand sunt rezervate si poti face o rezervare noua din sectiunea Inchirieri.</p>
      </div>
    `;
    els.vehicleForm.onsubmit = null;
    return;
  }
  const vehicle = state.vehicles.find((item) => item.id === state.editingVehicleId);
  const disabled = canEdit ? "" : "disabled";
  els.vehicleForm.innerHTML = `
    <h4>${vehicle ? "Editeaza vehicul" : "Adauga vehicul"}</h4>
    <label>Numar inmatriculare
      <input name="plate" value="${vehicle?.plate ?? ""}" ${disabled} required>
    </label>
    <label>Kilometri
      <input type="number" name="kilometers" min="0" value="${vehicle?.kilometers ?? ""}" ${disabled} required>
    </label>
    <label>Data fabricatiei
      <input type="date" name="fabricationDate" value="${sliceDate(vehicle?.fabricationDate) ?? ""}" ${disabled} required>
    </label>
    <label>Pret pe ora
      <input type="number" step="0.01" name="pricePerHour" value="${vehicle?.pricePerHour ?? ""}" ${disabled} required>
    </label>
    <label>Marca
      <select name="brandId" ${disabled}>${renderOptions(state.brands, vehicle?.brandId)}</select>
    </label>
    <label>Tip
      <select name="typeId" ${disabled}>${renderOptions(state.types, vehicle?.typeId)}</select>
    </label>
    <label>Clasa
      <select name="classId" ${disabled}>${renderOptions(state.classes, vehicle?.classId)}</select>
    </label>
    <label>Status
      <select name="status" ${disabled}>
        <option value="Disponibil" ${vehicle?.status === "Disponibil" ? "selected" : ""}>Disponibil</option>
        <option value="Inchiriat" ${vehicle?.status === "Inchiriat" ? "selected" : ""}>Inchiriat</option>
      </select>
    </label>
    <button type="submit" class="primary-button" ${disabled}>${vehicle ? "Salveaza vehicul" : "Adauga vehicul"}</button>
    ${vehicle ? `<button type="button" class="ghost-button" id="cancelVehicleEdit" ${disabled}>Renunta</button>` : ""}
  `;

  els.vehicleForm.onsubmit = async (event) => {
    event.preventDefault();
    if (!canEdit) {
      return;
    }

    const body = readForm(event.currentTarget);
    body.kilometers = Number(body.kilometers);
    body.pricePerHour = Number(body.pricePerHour);
    body.brandId = Number(body.brandId);
    body.typeId = Number(body.typeId);
    body.classId = Number(body.classId);

    try {
      if (vehicle) {
        await api(`/api/vehicles/${vehicle.id}`, {
          method: "PUT",
          body: JSON.stringify(body)
        });
      } else {
        await api("/api/vehicles", {
          method: "POST",
          body: JSON.stringify(body)
        });
      }
      state.editingVehicleId = null;
      await refreshData();
      showToast(vehicle ? "Vehicul actualizat." : "Vehicul adaugat.");
    } catch (error) {
      showToast(error.message);
    }
  };

  document.querySelector("#cancelVehicleEdit")?.addEventListener("click", () => {
    state.editingVehicleId = null;
    renderVehicleForm();
  });
}

function renderVehicles() {
  els.vehiclesTable.innerHTML = state.vehicles.map((vehicle) => `
    <tr>
      <td>${vehicle.plate}</td>
      <td>${vehicle.brandName}</td>
      <td>${vehicle.typeName}</td>
      <td>${vehicle.className}</td>
      <td>${vehicle.pricePerHour} lei</td>
      <td>${renderVehicleStatus(vehicle.availabilityStatus)}</td>
      <td>${renderAvailability(vehicle)}</td>
      <td>
        <div class="actions">
          ${state.user.role === "Administrator" ? `
            <button class="mini-button" data-edit-vehicle="${vehicle.id}">Editeaza</button>
            <button class="danger-button" data-delete-vehicle="${vehicle.id}">Sterge</button>
          ` : state.user.role === "Client" ? `
            <button class="primary-button" data-reserve-vehicle="${vehicle.id}">Rezerva</button>
          ` : `<span class="muted">Vizualizare</span>`}
        </div>
      </td>
    </tr>
  `).join("") || `<tr><td colspan="8" class="muted">Nu exista vehicule.</td></tr>`;

  els.vehiclesTable.querySelectorAll("[data-edit-vehicle]").forEach((button) => {
    button.addEventListener("click", () => {
      state.editingVehicleId = Number(button.dataset.editVehicle);
      renderVehicleForm();
    });
  });

  els.vehiclesTable.querySelectorAll("[data-delete-vehicle]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await api(`/api/vehicles/${button.dataset.deleteVehicle}`, { method: "DELETE" });
        await refreshData();
        showToast("Vehicul sters.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });

  els.vehiclesTable.querySelectorAll("[data-reserve-vehicle]").forEach((button) => {
    button.addEventListener("click", () => {
      state.selectedRentalVehicleId = Number(button.dataset.reserveVehicle);
      state.editingRentalId = null;
      state.currentView = "inchirieri";
      renderApp();
    });
  });
}

function renderCatalog() {
  const editable = state.user.role === "Administrator";
  const sections = [
    ["Marci", "brand", state.brands, "details"],
    ["Tipuri vehicule", "type", state.types, "details"],
    ["Clase vehicule", "class", state.classes, "description"]
  ];

  els.catalogCards.innerHTML = sections.map(([title, kind, items, descriptionKey]) => `
    <div class="table-card">
      <h4>${title}</h4>
      <div class="stack">
        ${items.map((item) => `
          <div class="note-card">
            <strong>${item.name}</strong>
            <p class="muted">${item[descriptionKey]}</p>
            ${editable ? `
              <div class="actions">
                <button class="mini-button" data-edit-catalog="${kind}-${item.id}">Editeaza</button>
                <button class="danger-button" data-delete-catalog="${kind}-${item.id}">Sterge</button>
              </div>
            ` : ""}
          </div>
        `).join("")}
        ${editable ? renderCatalogForm(kind, descriptionKey) : `<p class="muted">Doar administratorul poate modifica aceste liste.</p>`}
      </div>
    </div>
  `).join("");

  els.catalogCards.querySelectorAll("[data-edit-catalog]").forEach((button) => {
    button.addEventListener("click", () => {
      const [kind, id] = button.dataset.editCatalog.split("-");
      state.editingCatalog = { kind, id: Number(id) };
      renderCatalog();
    });
  });

  els.catalogCards.querySelectorAll("[data-delete-catalog]").forEach((button) => {
    button.addEventListener("click", async () => {
      const [kind, id] = button.dataset.deleteCatalog.split("-");
      try {
        await api(`/api/${catalogRoute(kind)}/${id}`, { method: "DELETE" });
        state.editingCatalog = null;
        await refreshData();
        showToast("Element sters.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });

  els.catalogCards.querySelectorAll("[data-catalog-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const kind = event.currentTarget.dataset.catalogForm;
      const body = readForm(event.currentTarget);
      if (kind === "class") {
        body.description = body.details;
        delete body.details;
      }
      const editing = state.editingCatalog?.kind === kind ? state.editingCatalog.id : null;
      try {
        await api(`/api/${catalogRoute(kind)}${editing ? `/${editing}` : ""}`, {
          method: editing ? "PUT" : "POST",
          body: JSON.stringify(body)
        });
        state.editingCatalog = null;
        await refreshData();
        showToast(editing ? "Element actualizat." : "Element adaugat.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

function renderCatalogForm(kind, descriptionKey) {
  const collection = kind === "brand" ? state.brands : kind === "type" ? state.types : state.classes;
  const editing = state.editingCatalog?.kind === kind ? collection.find((item) => item.id === state.editingCatalog.id) : null;
  return `
    <form class="form-card" data-catalog-form="${kind}">
      <label>Nume
        <input name="name" value="${editing?.name ?? ""}" required>
      </label>
      <label>${kind === "class" ? "Descriere" : "Detalii"}
        <textarea name="details" rows="3" required>${editing?.[descriptionKey] ?? ""}</textarea>
      </label>
      <button class="primary-button" type="submit">${editing ? "Salveaza" : "Adauga"}</button>
    </form>
  `;
}

function renderClientForm() {
  const canEdit = state.user.role === "Administrator" || state.user.role === "Angajat";
  const client = state.clients.find((item) => item.id === state.editingClientId);
  const disabled = canEdit ? "" : "disabled";
  els.clientForm.innerHTML = `
    <h4>${client ? "Editeaza client" : "Adauga client"}</h4>
    <label>Nume
      <input name="lastName" value="${client?.lastName ?? ""}" ${disabled} required>
    </label>
    <label>Prenume
      <input name="firstName" value="${client?.firstName ?? ""}" ${disabled} required>
    </label>
    <label>Adresa
      <input name="address" value="${client?.address ?? ""}" ${disabled} required>
    </label>
    <label>Email
      <input type="email" name="email" value="${client?.email ?? ""}" ${disabled} required>
    </label>
    <label>Telefon
      <input name="phone" value="${client?.phone ?? ""}" ${disabled} required>
    </label>
    <label>
      <input type="checkbox" name="blocked" ${client?.blocked ? "checked" : ""} ${disabled}>
      Marcheaza drept client nedorit
    </label>
    <label>Motiv incident
      <textarea name="blockedReason" rows="3" ${disabled}>${client?.blockedReason ?? ""}</textarea>
    </label>
    <button type="submit" class="primary-button" ${disabled}>${client ? "Salveaza client" : "Adauga client"}</button>
    ${client ? `<button type="button" class="ghost-button" id="cancelClientEdit" ${disabled}>Renunta</button>` : ""}
  `;

  els.clientForm.onsubmit = async (event) => {
    event.preventDefault();
    if (!canEdit) {
      return;
    }
    const body = readForm(event.currentTarget);
    body.blocked = event.currentTarget.querySelector('input[name="blocked"]').checked;
    try {
      if (client) {
        await api(`/api/clients/${client.id}`, {
          method: "PUT",
          body: JSON.stringify(body)
        });
      } else {
        await api("/api/clients", {
          method: "POST",
          body: JSON.stringify(body)
        });
      }
      state.editingClientId = null;
      await refreshData();
      showToast(client ? "Client actualizat." : "Client adaugat.");
    } catch (error) {
      showToast(error.message);
    }
  };

  document.querySelector("#cancelClientEdit")?.addEventListener("click", () => {
    state.editingClientId = null;
    renderClientForm();
  });
}

function renderClients() {
  els.clientsTable.innerHTML = state.clients.map((client) => `
    <tr>
      <td>${client.firstName} ${client.lastName}</td>
      <td>${client.email}</td>
      <td>${client.phone}</td>
      <td>${client.blocked ? `<span class="status-badge blocked">Nedorit</span>` : `<span class="status-badge available">Activ</span>`}</td>
      <td>
        <div class="actions">
          ${(state.user.role === "Administrator" || state.user.role === "Angajat") ? `
            <button class="mini-button" data-edit-client="${client.id}">Editeaza</button>
            <button class="ghost-button" data-toggle-client="${client.id}">${client.blocked ? "Reactiveaza" : "Blocheaza"}</button>
            <button class="danger-button" data-delete-client="${client.id}">Sterge</button>
          ` : `<span class="muted">Vizualizare</span>`}
        </div>
      </td>
    </tr>
  `).join("");

  els.clientsTable.querySelectorAll("[data-edit-client]").forEach((button) => {
    button.addEventListener("click", () => {
      state.editingClientId = Number(button.dataset.editClient);
      renderClientForm();
    });
  });

  els.clientsTable.querySelectorAll("[data-toggle-client]").forEach((button) => {
    button.addEventListener("click", async () => {
      const client = state.clients.find((item) => item.id === Number(button.dataset.toggleClient));
      try {
        if (client.blocked) {
          await api(`/api/clients/${client.id}/block`, { method: "DELETE" });
        } else {
          const reason = prompt("Introdu motivul incidentului:", "Incident operational.");
          if (!reason) {
            return;
          }
          await api(`/api/clients/${client.id}/block`, {
            method: "POST",
            body: JSON.stringify({ reason })
          });
        }
        await refreshData();
        showToast(client.blocked ? "Client reactivat." : "Client marcat ca nedorit.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });

  els.clientsTable.querySelectorAll("[data-delete-client]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await api(`/api/clients/${button.dataset.deleteClient}`, { method: "DELETE" });
        await refreshData();
        showToast("Client sters.");
      } catch (error) {
        showToast(error.message);
      }
    });
  });
}

function renderRentalForm() {
  const reservableVehicles = state.user.role === "Client"
    ? state.vehicles
    : state.vehicles;
  const isClient = state.user.role === "Client";
  const canManageRentals = ["Administrator", "Angajat", "Manager"].includes(state.user.role);
  const canOverridePrice = ["Administrator", "Manager"].includes(state.user.role);
  const rental = state.rentals.find((item) => item.id === state.editingRentalId);
  const selectedVehicleId = rental?.vehicleId ?? state.selectedRentalVehicleId ?? reservableVehicles[0]?.id ?? null;
  const selectedVehicle = state.vehicles.find((vehicle) => vehicle.id === selectedVehicleId);
  const suggestedStart = rental?.startDate
    ? sliceDateTime(rental.startDate)
    : suggestedRentalStart(selectedVehicle);
  const calculatedCostPreview = selectedVehicle && suggestedStart && (rental?.endDate || "")
    ? calculateEstimatedCost(selectedVehicle.pricePerHour, suggestedStart, rental?.endDate ? sliceDateTime(rental.endDate) : "")
    : "";
  els.rentalForm.innerHTML = `
    <h4>${isClient ? "Inchiriaza o masina" : rental ? "Modifica rezervare" : "Inregistreaza inchiriere"}</h4>
    ${isClient ? `
      <div class="note-card">
        <strong>Client</strong>
        <p class="muted">${state.clientProfile ? `${state.clientProfile.firstName} ${state.clientProfile.lastName}` : state.user.username}</p>
      </div>
    ` : `
      <label>Client
        <select name="clientId" required>${renderOptions(state.clients, rental?.clientId ?? null, (item) => `${item.firstName} ${item.lastName}`)}</select>
      </label>
    `}
    <label>Vehicul
      <select name="vehicleId" required>${renderOptions(reservableVehicles, selectedVehicleId, (item) => `${item.plate} - ${item.pricePerHour} lei/ora - ${item.availabilityStatus}`)}</select>
    </label>
    <div class="note-card">
      <strong>Masina selectata</strong>
      <p class="muted">${selectedVehicle ? vehicleDisplayName(selectedVehicle) : "Nicio masina selectata."}</p>
    </div>
    <div class="note-card" id="rentalVehicleInfo">${selectedVehicle ? vehicleReservationText(selectedVehicle) : "Selecteaza un vehicul pentru a vedea detaliile de disponibilitate."}</div>
    <label>Data inceput
      <input type="datetime-local" name="startDate" value="${suggestedStart || ""}" required>
    </label>
    <label>Data final
      <input type="datetime-local" name="endDate" value="${rental?.endDate ? sliceDateTime(rental.endDate) : ""}" required>
    </label>
    ${canOverridePrice ? `
      <label>Cost total
        <input type="number" step="0.01" min="0" name="totalCost" value="${rental?.totalCost ?? calculatedCostPreview}" required>
      </label>
      <small>Ca ${state.user.role.toLowerCase()} poti ajusta manual pretul final al rezervarii.</small>
    ` : `
      <small>Costul total se calculeaza automat in functie de intervalul selectat.</small>
    `}
    <button class="primary-button" type="submit">${rental ? "Salveaza modificarile" : "Salveaza inchirierea"}</button>
    ${rental ? `<button type="button" class="ghost-button" id="cancelRentalEdit">Renunta</button>` : ""}
  `;

  const updateCostPreview = () => {
    if (!canOverridePrice) {
      return;
    }
    const vehicle = state.vehicles.find((item) => item.id === Number(els.rentalForm.querySelector('select[name="vehicleId"]').value));
    const startValue = els.rentalForm.querySelector('input[name="startDate"]').value;
    const endValue = els.rentalForm.querySelector('input[name="endDate"]').value;
    const costInput = els.rentalForm.querySelector('input[name="totalCost"]');
    if (!costInput || !vehicle || !startValue || !endValue) {
      return;
    }
    if (!rental) {
      const estimated = calculateEstimatedCost(vehicle.pricePerHour, startValue, endValue);
      if (estimated !== "") {
        costInput.value = estimated;
      }
    }
  };

  els.rentalForm.querySelector('select[name="vehicleId"]').addEventListener("change", (event) => {
    const vehicle = state.vehicles.find((item) => item.id === Number(event.target.value));
    els.rentalForm.querySelector("#rentalVehicleInfo").innerHTML = vehicleReservationText(vehicle);
    els.rentalForm.querySelectorAll(".note-card .muted")[0].textContent = vehicleDisplayName(vehicle);
    const startInput = els.rentalForm.querySelector('input[name="startDate"]');
    state.selectedRentalVehicleId = vehicle?.id ?? null;
    if (!rental) {
      startInput.value = suggestedRentalStart(vehicle);
    }
    updateCostPreview();
  });

  els.rentalForm.querySelector('input[name="startDate"]').addEventListener("change", updateCostPreview);
  els.rentalForm.querySelector('input[name="endDate"]').addEventListener("change", updateCostPreview);

  els.rentalForm.onsubmit = async (event) => {
    event.preventDefault();
    const body = readForm(event.currentTarget);
    if (!isClient) {
      body.clientId = Number(body.clientId);
    }
    body.vehicleId = Number(body.vehicleId);
    if (canOverridePrice && body.totalCost !== undefined) {
      body.totalCost = Number(body.totalCost);
    } else {
      delete body.totalCost;
    }
    try {
      await api(rental ? `/api/rentals/${rental.id}` : "/api/rentals", {
        method: rental ? "PUT" : "POST",
        body: JSON.stringify(body)
      });
      state.editingRentalId = null;
      state.selectedRentalVehicleId = null;
      await refreshData();
      showToast(rental ? "Rezervare actualizata." : "Inchiriere inregistrata.");
    } catch (error) {
      showToast(error.message);
    }
  };

  document.querySelector("#cancelRentalEdit")?.addEventListener("click", () => {
    state.editingRentalId = null;
    state.selectedRentalVehicleId = null;
    renderRentalForm();
  });
}

function renderRentals() {
  els.rentalsTable.innerHTML = state.rentals.map((rental) => `
    <tr>
      <td>${rental.clientName}</td>
      <td>${rental.vehiclePlate}</td>
      <td>${formatDate(rental.startDate)}<br><span class="muted">${formatDate(rental.endDate)}</span></td>
      <td>${rental.durationHours} ore</td>
      <td>${rental.totalCost} lei</td>
      <td>
        ${["Administrator", "Angajat", "Manager"].includes(state.user.role) ? `<button class="mini-button" data-edit-rental="${rental.id}">Modifica</button>` : `<span class="muted">Vizualizare</span>`}
      </td>
    </tr>
  `).join("") || `<tr><td colspan="6" class="muted">Nu exista inchirieri.</td></tr>`;

  els.rentalsTable.querySelectorAll("[data-edit-rental]").forEach((button) => {
    button.addEventListener("click", () => {
      state.editingRentalId = Number(button.dataset.editRental);
      state.selectedRentalVehicleId = null;
      renderRentalForm();
    });
  });
}

function renderRentalHints() {
  els.rentalHints.innerHTML = `
    <h4>Reguli de business</h4>
    <ul>
      <li>Un vehicul indisponibil nu poate fi inchiriat simultan de alt client.</li>
      <li>Clientii din lista neagra sunt blocati automat prin trigger si validare backend.</li>
      <li>Durata si costul total se calculeaza automat in backend.</li>
      <li>Statusul vehiculului devine automat "Inchiriat" dupa salvare.</li>
    </ul>
  `;
}

function renderHistory() {
  els.historyTable.innerHTML = state.history.map((entry) => `
    <tr>
      <td>${formatDate(entry.timestamp)}</td>
      <td>${entry.username}</td>
      <td>${entry.entity}</td>
      <td>${entry.action}</td>
      <td>${entry.details}</td>
    </tr>
  `).join("") || `<tr><td colspan="5" class="muted">Nu exista istoric.</td></tr>`;
}

function renderReports() {
  if (!state.reports || state.user.role === "Client") {
    els.reportsGrid.innerHTML = "";
    return;
  }
  const reports = [
    ["Raport inchirieri", `${state.reports.rentals.total}`, "Totalul inchirierilor inregistrate."],
    ["Venit total", `${state.reports.rentals.revenue} lei`, "Suma costurilor tuturor inchirierilor."],
    ["Vehicule disponibile", `${state.reports.vehicles.available}`, "Numarul de vehicule disponibile acum."],
    ["Total vehicule", `${state.reports.vehicles.total}`, "Flota disponibila in sistem."],
    ["Clienti activi", `${state.reports.clients.total}`, "Total clienti inregistrati."],
    ["Clienti nedoriti", `${state.reports.clients.blocked}`, "Clienti care nu pot inchiria."],
    ["Vehicul cel mai inchiriat", state.reports.topVehicle?.nr_inmatriculare ?? "N/A", "Indicator de utilizare flota."],
    ["Client cel mai activ", state.reports.topClient?.nume_complet ?? "N/A", "Client cu cele mai multe inchirieri."]
  ];

  els.reportsGrid.innerHTML = reports.map(([title, value, description]) => `
    <article class="metric-card">
      <span>${title}</span>
      <strong>${value}</strong>
      <p class="muted">${description}</p>
    </article>
  `).join("");
}

function renderReviews() {
  if (state.user.role !== "Client") {
    els.reviewForm.innerHTML = "";
    els.reviewsList.innerHTML = "";
    return;
  }

  els.reviewForm.innerHTML = `
    <h4>Lasa o recenzie</h4>
    <label>Rating
      <select name="rating">
        <option value="5">5 stele</option>
        <option value="4">4 stele</option>
        <option value="3">3 stele</option>
        <option value="2">2 stele</option>
        <option value="1">1 stea</option>
      </select>
    </label>
    <label>Titlu
      <input name="title" required>
    </label>
    <label>Comentariu
      <textarea name="content" rows="5" required></textarea>
    </label>
    <button type="submit" class="primary-button">Publica recenzia</button>
  `;
  els.reviewForm.onsubmit = async (event) => {
    event.preventDefault();
    const body = readForm(event.currentTarget);
    body.rating = Number(body.rating);
    try {
      await api("/api/reviews", {
        method: "POST",
        body: JSON.stringify(body)
      });
      await refreshData();
      event.currentTarget.reset();
      showToast("Recenzie adaugata.");
    } catch (error) {
      showToast(error.message);
    }
  };

  els.reviewsList.innerHTML = state.reviews.map((review) => `
    <article class="note-card">
      <strong>${review.title}</strong>
      <p>${"★".repeat(review.rating)}${"☆".repeat(5 - review.rating)}</p>
      <p class="muted">${review.content}</p>
      <small class="muted">${review.clientName} • ${formatDate(review.createdAt)}</small>
    </article>
  `).join("") || `<div class="note-card"><p class="muted">Nu exista recenzii publicate.</p></div>`;
}

function renderContact() {
  if (state.user.role !== "Client") {
    els.companyDetails.innerHTML = "";
    els.messageForm.innerHTML = "";
    return;
  }

  els.companyDetails.innerHTML = `
    <h4>RentFlow</h4>
    <p class="muted">Suntem o firma de inchirieri auto cu flota variata, suport rapid si preluare flexibila.</p>
    <ul>
      <li>Telefon: 021 555 44 33</li>
      <li>Email: contact@rentflow.ro</li>
      <li>Program: Luni - Duminica, 08:00 - 22:00</li>
      <li>Adresa: Bucuresti, Bd. Unirii nr. 10</li>
    </ul>
  `;

  els.messageForm.innerHTML = `
    <h4>Trimite un mesaj</h4>
    <label>Subiect
      <input name="subject" required>
    </label>
    <label>Mesaj
      <textarea name="content" rows="6" required></textarea>
    </label>
    <button type="submit" class="primary-button">Trimite mesajul</button>
  `;
  els.messageForm.onsubmit = async (event) => {
    event.preventDefault();
    try {
      await api("/api/messages", {
        method: "POST",
        body: JSON.stringify(readForm(event.currentTarget))
      });
      event.currentTarget.reset();
      showToast("Mesaj trimis.");
    } catch (error) {
      showToast(error.message);
    }
  };
}

function renderMessages() {
  if (!["Administrator", "Angajat", "Manager"].includes(state.user.role)) {
    els.messagesList.innerHTML = "";
    return;
  }
  els.messagesList.innerHTML = state.messages.map((message) => `
    <article class="note-card">
      <strong>${message.subject}</strong>
      <p class="muted">${message.content}</p>
      <small class="muted">${message.clientName} • ${message.clientEmail} • ${message.clientPhone} • ${formatDate(message.createdAt)}</small>
    </article>
  `).join("") || `<div class="note-card"><p class="muted">Nu exista mesaje primite.</p></div>`;
}

async function refreshData() {
  await loadBootstrap();
}

async function loadVehicles() {
  if (!state.user) {
    return;
  }
  try {
    state.vehicles = await api(`/api/vehicles?search=${encodeURIComponent(els.vehicleSearch.value.trim())}&status=${encodeURIComponent(els.vehicleStatusFilter.value)}`);
    renderVehicles();
    renderRentalForm();
    renderRentalHints();
  } catch (error) {
    showToast(error.message);
  }
}

function readForm(form) {
  const data = new FormData(form);
  return Object.fromEntries(data.entries());
}

function renderOptions(items, selectedId, labelGetter = (item) => item.name) {
  return items.map((item) => `
    <option value="${item.id}" ${item.id === selectedId ? "selected" : ""}>${labelGetter(item)}</option>
  `).join("");
}

function renderVehicleStatus(status) {
  return status === "Disponibil"
    ? `<span class="status-badge available">${status}</span>`
    : `<span class="status-badge rented">${status}</span>`;
}

function catalogRoute(kind) {
  if (kind === "brand") return "brands";
  if (kind === "type") return "types";
  return "classes";
}

function formatDate(value) {
  return new Intl.DateTimeFormat("ro-RO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function sliceDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderAvailability(vehicle) {
  if (vehicle.reservedUntil) {
    return `<span class="muted">Pana la ${formatDate(vehicle.reservedUntil)}</span>`;
  }
  if (vehicle.nextReservationStart) {
    return `<span class="muted">Liber pana la ${formatDate(vehicle.nextReservationStart)}</span>`;
  }
  return `<span class="muted">Disponibil acum</span>`;
}

function vehicleReservationText(vehicle) {
  if (!vehicle) {
    return "Selecteaza un vehicul.";
  }
  if (vehicle.reservedUntil) {
    return `Vehiculul este rezervat pana la ${formatDate(vehicle.reservedUntil)}. Poti face rezervare incepand dupa acest moment.`;
  }
  if (vehicle.nextReservationStart) {
    return `Vehicul disponibil acum. Urmatoarea rezervare incepe la ${formatDate(vehicle.nextReservationStart)}.`;
  }
  return "Vehicul disponibil pentru rezervare imediata.";
}

function vehicleDisplayName(vehicle) {
  if (!vehicle) {
    return "Nicio masina selectata.";
  }
  return `${vehicle.brandName} ${vehicle.typeName} ${vehicle.className} - ${vehicle.plate}`;
}

function suggestedRentalStart(vehicle) {
  if (!vehicle) {
    return "";
  }
  const start = vehicle.reservedUntil ? new Date(vehicle.reservedUntil) : new Date();
  start.setMinutes(start.getMinutes() + 30);
  return sliceDateTime(start);
}

function calculateEstimatedCost(pricePerHour, startValue, endValue) {
  const startDate = new Date(startValue);
  const endDate = new Date(endValue);
  const diff = Math.ceil((endDate - startDate) / 36e5);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || diff <= 0) {
    return "";
  }
  return (diff * Number(pricePerHour)).toFixed(2);
}

function sliceDate(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(showToast.timeoutId);
  showToast.timeoutId = setTimeout(() => els.toast.classList.add("hidden"), 2600);
}

function switchAuthTab(tab) {
  document.querySelectorAll("[data-auth-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.authTab === tab);
  });
  document.querySelector("#loginForm").classList.toggle("hidden", tab !== "login");
  document.querySelector("#registerForm").classList.toggle("hidden", tab !== "register");
  if (tab === "register") {
    toggleRegisterClientFields();
  }
}

function toggleRegisterClientFields() {
  const role = document.querySelector('#registerForm select[name="role"]').value;
  const clientBox = document.querySelector("#clientRegisterFields");
  const isClient = role === "Client";
  clientBox.classList.toggle("hidden", !isClient);
  clientBox.querySelectorAll("input").forEach((input) => {
    input.required = isClient;
  });
}
