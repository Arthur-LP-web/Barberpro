const form = document.getElementById("bookingForm");
const bookingList = document.getElementById("bookingList");

const barberproDB = window.barberproSupabase;

let bookings = [];
let currentUser = null;
let loading = false;

const prices = {
  "Corte de cabelo": 35,
  "Barba": 25,
  "Corte + Barba": 50,
  "Sobrancelha": 15
};

function getLocalDateString(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

const todayString = getLocalDateString();
const currentMonth = todayString.slice(0, 7);

const todayElement = document.getElementById("today");

if (todayElement) {
  todayElement.textContent = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

const dateInput = document.getElementById("date");

if (dateInput) dateInput.min = todayString;

function formatMoney(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function showError(message) {
  console.error(message);
  alert("Erro: " + message);
}

// ======================================
// PAINEL FINANCEIRO
// ======================================

function createFinancialDashboard() {
  if (document.getElementById("financialDashboard")) return;

  const dashboard = document.createElement("section");
  dashboard.id = "financialDashboard";
  dashboard.className = "panel";

  dashboard.innerHTML = `
    <div class="finance-header">
      <div>
        <h2>Painel financeiro</h2>
        <p>Acompanhe os resultados da sua barbearia.</p>
      </div>
    </div>

    <div class="finance-grid">
      <div class="finance-card">
        <span>Faturamento de hoje</span>
        <strong id="dailyRevenue">R$ 0,00</strong>
        <small>Serviços concluídos hoje</small>
      </div>

      <div class="finance-card">
        <span>Faturamento do mês</span>
        <strong id="monthlyRevenue">R$ 0,00</strong>
        <small>Serviços concluídos neste mês</small>
      </div>

      <div class="finance-card">
        <span>Atendimentos concluídos</span>
        <strong id="totalFinished">0</strong>
        <small>Total de serviços finalizados</small>
      </div>

      <div class="finance-card">
        <span>Atendimentos de hoje</span>
        <strong id="finishedToday">0</strong>
        <small>Serviços finalizados hoje</small>
      </div>
    </div>

    <div class="finance-history">
      <h3>Histórico financeiro</h3>
      <div id="financialHistory">
        <p class="empty">Nenhum serviço concluído ainda.</p>
      </div>
    </div>
  `;

  const style = document.createElement("style");
  style.id = "financialDashboardStyles";

  style.textContent = `
    #financialDashboard {
      margin-bottom: 24px;
    }

    #financialDashboard .finance-header {
      margin-bottom: 20px;
    }

    #financialDashboard .finance-header h2 {
      margin-bottom: 6px;
    }

    #financialDashboard .finance-header p {
      color: #94a3b8;
      margin: 0;
    }

    #financialDashboard .finance-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    #financialDashboard .finance-card {
      background: #101a2b;
      border: 1px solid #263852;
      border-radius: 14px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }

    #financialDashboard .finance-card span {
      color: #94a3b8;
      font-size: 13px;
    }

    #financialDashboard .finance-card strong {
      color: #60a5fa;
      font-size: 25px;
      overflow-wrap: anywhere;
    }

    #financialDashboard .finance-card small {
      color: #94a3b8;
      font-size: 12px;
    }

    #financialDashboard .finance-history {
      margin-top: 26px;
    }

    #financialDashboard .finance-history h3 {
      margin-bottom: 15px;
    }

    #financialDashboard .history-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 13px 0;
      border-bottom: 1px solid #263852;
    }

    #financialDashboard .history-info {
      display: flex;
      flex-direction: column;
      gap: 5px;
      min-width: 0;
    }

    #financialDashboard .history-info strong {
      color: #e2e8f0;
      overflow-wrap: anywhere;
    }

    #financialDashboard .history-info small {
      color: #94a3b8;
    }

    #financialDashboard .history-price {
      color: #70d69a;
      font-weight: bold;
      white-space: nowrap;
    }

    @media (max-width: 600px) {
      #financialDashboard .finance-grid {
        grid-template-columns: 1fr;
      }
    }
  `;

  document.head.appendChild(style);

  const bookingPanel = bookingList.closest(".panel");

  if (bookingPanel && bookingPanel.parentNode) {
    bookingPanel.parentNode.insertBefore(dashboard, bookingPanel);
  } else {
    document.body.appendChild(dashboard);
  }
}

function renderFinancialDashboard() {
  const completedBookings = bookings.filter(b => b.completed);

  const completedToday = completedBookings.filter(
    b => b.date === todayString
  );

  const completedThisMonth = completedBookings.filter(
    b => b.date && b.date.startsWith(currentMonth)
  );

  const dailyRevenue = completedToday.reduce(
    (sum, b) => sum + Number(b.price || 0), 0
  );

  const monthlyRevenue = completedThisMonth.reduce(
    (sum, b) => sum + Number(b.price || 0), 0
  );

  document.getElementById("dailyRevenue").textContent =
    formatMoney(dailyRevenue);

  document.getElementById("monthlyRevenue").textContent =
    formatMoney(monthlyRevenue);

  document.getElementById("totalFinished").textContent =
    completedBookings.length;

  document.getElementById("finishedToday").textContent =
    completedToday.length;

  const history = document.getElementById("financialHistory");
  history.innerHTML = "";

  const recentBookings = completedBookings
    .slice()
    .sort((a, b) =>
      (b.date + b.time).localeCompare(a.date + a.time)
    )
    .slice(0, 10);

  if (recentBookings.length === 0) {
    history.innerHTML =
      '<p class="empty">Nenhum serviço concluído ainda.</p>';
    return;
  }

  recentBookings.forEach(booking => {
    const item = document.createElement("div");
    item.className = "history-item";

    const info = document.createElement("div");
    info.className = "history-info";

    const name = document.createElement("strong");
    name.textContent = booking.client;

    const details = document.createElement("small");
    details.textContent =
      `${booking.service} • ${booking.date.split("-").reverse().join("/")} às ${booking.time}`;

    const price = document.createElement("strong");
    price.className = "history-price";
    price.textContent = formatMoney(booking.price);

    info.append(name, details);
    item.append(info, price);
    history.appendChild(item);
  });
}

// ======================================
// ÁREA DE CLIENTES
// ======================================

function createCustomerDashboard() {
  if (document.getElementById("customerDashboard")) return;

  const section = document.createElement("section");
  section.id = "customerDashboard";
  section.className = "panel";

  section.innerHTML = `
    <div class="customer-header">
      <div>
        <h2>Clientes</h2>
        <p>Conheça seus clientes e acompanhe o histórico deles.</p>
      </div>
      <span id="customerCount">0 clientes</span>
    </div>

    <input
      id="customerSearch"
      type="search"
      placeholder="Pesquisar por nome ou telefone..."
      aria-label="Pesquisar clientes"
    >

    <div id="customerList">
      <p class="empty">Nenhum cliente cadastrado ainda.</p>
    </div>
  `;

  const style = document.createElement("style");
  style.id = "customerDashboardStyles";

  style.textContent = `
    #customerDashboard {
      margin-bottom: 24px;
    }

    #customerDashboard .customer-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 18px;
    }

    #customerDashboard .customer-header h2 {
      margin-bottom: 6px;
    }

    #customerDashboard .customer-header p {
      color: #94a3b8;
      margin: 0;
    }

    #customerDashboard #customerCount {
      color: #60a5fa;
      font-size: 13px;
    }

    #customerDashboard #customerSearch {
      width: 100%;
      box-sizing: border-box;
      padding: 13px 15px;
      margin-bottom: 18px;
      border-radius: 10px;
      border: 1px solid #263852;
      background: #101a2b;
      color: #e2e8f0;
      outline: none;
    }

    #customerDashboard #customerSearch:focus {
      border-color: #3b82f6;
    }

    #customerDashboard .customer-card {
      background: #101a2b;
      border: 1px solid #263852;
      border-radius: 13px;
      padding: 17px;
      margin-bottom: 13px;
    }

    #customerDashboard .customer-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
    }

    #customerDashboard .customer-name {
      color: #e2e8f0;
      font-size: 16px;
      font-weight: 700;
    }

    #customerDashboard .customer-phone {
      color: #94a3b8;
      display: block;
      margin-top: 5px;
      font-size: 13px;
    }

    #customerDashboard .customer-spent {
      color: #70d69a;
      font-weight: 700;
      white-space: nowrap;
    }

    #customerDashboard .customer-stats {
      display: flex;
      gap: 18px;
      flex-wrap: wrap;
      margin-top: 14px;
      color: #94a3b8;
      font-size: 13px;
    }

    #customerDashboard details {
      margin-top: 15px;
      border-top: 1px solid #263852;
      padding-top: 12px;
    }

    #customerDashboard summary {
      color: #60a5fa;
      cursor: pointer;
      font-size: 13px;
    }

    #customerDashboard .customer-visit {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid #263852;
      font-size: 13px;
    }

    #customerDashboard .customer-visit span {
      color: #cbd5e1;
    }

    #customerDashboard .customer-visit small {
      color: #94a3b8;
      text-align: right;
    }

    @media (max-width: 600px) {
      #customerDashboard .customer-top {
        flex-direction: column;
      }
    }
  `;

  document.head.appendChild(style);

  const bookingPanel = bookingList.closest(".panel");

  if (bookingPanel && bookingPanel.parentNode) {
    bookingPanel.parentNode.insertBefore(section, bookingPanel);
  } else {
    document.body.appendChild(section);
  }

  document.getElementById("customerSearch")
    .addEventListener("input", renderCustomers);
}

function getCustomers() {
  const customerMap = new Map();

  bookings.forEach(booking => {
    const phoneDigits = String(booking.phone || "").replace(/\D/g, "");
    const key = phoneDigits || String(booking.client || "").toLowerCase();

    if (!customerMap.has(key)) {
      customerMap.set(key, {
        name: booking.client,
        phone: booking.phone,
        bookings: []
      });
    }

    const customer = customerMap.get(key);

    customer.bookings.push(booking);

    if (
      (booking.date + booking.time) >
      (customer.lastDate || "")
    ) {
      customer.name = booking.client;
      customer.phone = booking.phone;
      customer.lastDate = booking.date + booking.time;
    }
  });

  return Array.from(customerMap.values()).map(customer => {
    const completed = customer.bookings.filter(b => b.completed);

    const totalSpent = completed.reduce(
      (sum, b) => sum + Number(b.price || 0), 0
    );

    customer.bookings.sort((a, b) =>
      (b.date + b.time).localeCompare(a.date + a.time)
    );

    return {
      ...customer,
      totalSpent,
      completedCount: completed.length,
      totalBookings: customer.bookings.length
    };
  }).sort((a, b) => a.name.localeCompare(b.name));
}


function renderCustomers() {
  const customerList = document.getElementById("customerList");
  const customerCount = document.getElementById("customerCount");

  if (!customerList || !customerCount) return;

  const customers = getCustomers();

  customerCount.textContent =
    `${customers.length} ${customers.length === 1 ? "cliente" : "clientes"}`;

  const searchTerm = (
    document.getElementById("customerSearch")?.value || ""
  ).toLowerCase();

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchTerm) ||
    String(customer.phone).toLowerCase().includes(searchTerm)
  );

  customerList.innerHTML = "";

  if (customers.length === 0) {
    customerList.innerHTML =
      '<p class="empty">Nenhum cliente cadastrado ainda.</p>';
    return;
  }

  if (filteredCustomers.length === 0) {
    customerList.innerHTML =
      '<p class="empty">Nenhum cliente encontrado.</p>';
    return;
  }

  filteredCustomers.forEach(customer => {
    const card = document.createElement("article");
    card.className = "customer-card";

    const top = document.createElement("div");
    top.className = "customer-top";

    const identity = document.createElement("div");

    const name = document.createElement("div");
    name.className = "customer-name";
    name.textContent = customer.name;

    const phone = document.createElement("small");
    phone.className = "customer-phone";
    phone.textContent = customer.phone;

    identity.append(name, phone);

    const spent = document.createElement("strong");
    spent.className = "customer-spent";
    spent.textContent = formatMoney(customer.totalSpent);

    top.append(identity, spent);

    const stats = document.createElement("div");
    stats.className = "customer-stats";

    const visits = document.createElement("span");
    visits.textContent =
      `${customer.completedCount} atendimentos concluídos`;

    const appointments = document.createElement("span");
    appointments.textContent =
      `${customer.totalBookings} agendamentos`;

    stats.append(visits, appointments);

    // BOTÃO DO WHATSAPP
    const whatsappButton = document.createElement("button");
    whatsappButton.type = "button";
    whatsappButton.textContent = "📲 Chamar no WhatsApp";

    whatsappButton.style.cssText = `
      background: #16a34a;
      color: white;
      border: none;
      border-radius: 9px;
      padding: 11px 16px;
      margin-top: 15px;
      cursor: pointer;
      font-weight: bold;
      font-size: 13px;
    `;

    const digits = String(customer.phone || "").replace(/\D/g, "");

    let whatsappNumber = "";

    if (digits.startsWith("55") && (digits.length === 12 || digits.length === 13)) {
      whatsappNumber = digits;
    } else if (digits.length === 10 || digits.length === 11) {
      whatsappNumber = "55" + digits;
    }

    if (!whatsappNumber) {
      whatsappButton.disabled = true;
      whatsappButton.textContent = "Número inválido para WhatsApp";
      whatsappButton.style.opacity = "0.5";
      whatsappButton.style.cursor = "not-allowed";
    } else {
      whatsappButton.addEventListener("click", () => {
        const message =
          `Olá, ${customer.name}! Tudo bem? Aqui é da barbearia. Como podemos ajudar?`;

        const url =
          `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

        window.open(url, "_blank", "noopener,noreferrer");
      });
    }

    const details = document.createElement("details");

    const summary = document.createElement("summary");
    summary.textContent = "Ver histórico de serviços";

    details.appendChild(summary);

    customer.bookings.slice(0, 10).forEach(booking => {
      const visit = document.createElement("div");
      visit.className = "customer-visit";

      const description = document.createElement("span");
      description.textContent =
        `${booking.service} • ${booking.date.split("-").reverse().join("/")}`;

      const result = document.createElement("small");
      result.textContent = booking.completed
        ? `Concluído • ${formatMoney(booking.price)}`
        : "Agendado • Pendente";

      visit.append(description, result);
      details.appendChild(visit);
    });

    card.append(top, stats, whatsappButton, details);
    customerList.appendChild(card);
  });
}


// ======================================
// AGENDAMENTOS
// ======================================

function renderBookings() {
  const total = bookings.length;
  const completed = bookings.filter(b => b.completed).length;
  const pending = total - completed;

  document.getElementById("total").textContent = total;
  document.getElementById("pending").textContent = pending;
  document.getElementById("completed").textContent = completed;

  const revenue = bookings
    .filter(b => b.completed)
    .reduce((sum, b) => sum + Number(b.price || 0), 0);

  document.getElementById("revenue").textContent =
    formatMoney(revenue);

  document.getElementById("count").textContent =
    `${total} registros`;

  renderFinancialDashboard();
  renderCustomers();

  if (total === 0) {
    bookingList.innerHTML =
      '<p class="empty">Nenhum agendamento cadastrado ainda.</p>';
    return;
  }

  bookingList.innerHTML = "";

  const searchTerm = (
    document.getElementById("search")?.value || ""
  ).toLowerCase();

  const filteredBookings = bookings.filter(b =>
    [b.client, b.phone, b.service, b.date]
      .some(value =>
        String(value).toLowerCase().includes(searchTerm)
      )
  );

  if (filteredBookings.length === 0) {
    bookingList.innerHTML =
      '<p class="empty">Nenhum agendamento encontrado.</p>';
    return;
  }

  filteredBookings
    .slice()
    .sort((a, b) =>
      (a.date + a.time).localeCompare(b.date + b.time)
    )
    .forEach(booking => {
      const item = document.createElement("article");
      item.className = "booking";

      const info = document.createElement("div");
      info.className = "booking-info";

      const name = document.createElement("strong");
      name.textContent = booking.client;

      const details = document.createElement("small");
      details.textContent =
        `${booking.service} | ${booking.phone} | ` +
        `${booking.date.split("-").reverse().join("/")} às ${booking.time}`;

      const status = document.createElement("small");
      status.textContent = booking.completed
        ? "✓ Atendimento concluído"
        : "● Aguardando atendimento";

      status.style.color = booking.completed
        ? "#70d69a"
        : "#d8aa54";

      const price = document.createElement("small");
      price.textContent = "Valor: " + formatMoney(booking.price);

      info.append(
        name,
        details,
        document.createElement("br"),
        status,
        document.createElement("br"),
        price
      );

      const actions = document.createElement("div");
      actions.className = "actions";

      if (!booking.completed) {
        const doneButton = document.createElement("button");
        doneButton.className = "done";
        doneButton.textContent = "Concluir";

        doneButton.addEventListener("click", async () => {
          await updateBooking(booking.id, {
            completed: true
          });
        });

        actions.appendChild(doneButton);
      }

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete";
      deleteButton.textContent = "Excluir";

      deleteButton.addEventListener("click", async () => {
        if (confirm("Deseja excluir este agendamento?")) {
          await deleteBooking(booking.id);
        }
      });

      actions.appendChild(deleteButton);
      item.append(info, actions);
      bookingList.appendChild(item);
    });
}

// ======================================
// BANCO DE DADOS
// ======================================

async function loadBookings() {
  if (!currentUser) {
    bookings = [];
    renderBookings();
    return;
  }

  loading = true;

  const { data, error } = await barberproDB
    .from("bookings")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("booking_date", { ascending: true });

  loading = false;

  if (error) {
    showError("Erro ao carregar agendamentos: " + error.message);
    return;
  }

  bookings = (data || []).map(row => ({
    id: row.id,
    client: row.client,
    phone: row.phone,
    service: row.service,
    price: Number(row.price || 0),
    date: row.booking_date,
    time: row.booking_time,
    completed: row.completed
  }));

  renderBookings();
}

async function updateBooking(id, changes) {
  if (!currentUser) return;

  const { error } = await barberproDB
    .from("bookings")
    .update(changes)
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (error) {
    showError("Erro ao atualizar: " + error.message);
    return;
  }

  await loadBookings();
}

async function deleteBooking(id) {
  if (!currentUser) return;

  const { error } = await barberproDB
    .from("bookings")
    .delete()
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (error) {
    showError("Erro ao excluir: " + error.message);
    return;
  }

  await loadBookings();
}

// ======================================
// NOVO AGENDAMENTO
// ======================================

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!currentUser) {
    alert("Entre na sua conta antes de cadastrar.");
    return;
  }

  if (loading) return;

  const client = document.getElementById("client").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const service = document.getElementById("service").value;
  const date = document.getElementById("date").value;
  const time = document.getElementById("time").value;

  if (!client || !phone || !service || !date || !time) {
    alert("Preencha todos os campos.");
    return;
  }

  if (date < todayString) {
    alert("Escolha uma data válida.");
    return;
  }

  const conflict = bookings.some(b =>
    b.date === date && b.time === time && !b.completed
  );

  if (conflict) {
    alert("Já existe um agendamento pendente nesse horário.");
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');

  if (submitButton) submitButton.disabled = true;

  try {
    const { error } = await barberproDB
      .from("bookings")
      .insert({
        user_id: currentUser.id,
        client,
        phone,
        service,
        price: prices[service] || 0,
        booking_date: date,
        booking_time: time,
        completed: false
      });

    if (error) {
      showError("Não foi possível cadastrar: " + error.message);
      return;
    }

    await loadBookings();

    form.reset();

    document.getElementById("date").min = todayString;

    alert("Agendamento cadastrado com sucesso!");

  } catch (error) {
    showError(error.message);

  } finally {
    if (submitButton) submitButton.disabled = false;
  }
});

// ======================================
// INICIALIZAÇÃO
// ======================================

async function initializeBarberPro() {
  if (!barberproDB) {
    showError("Cliente Supabase não encontrado. Confira supabase.js.");
    return;
  }

  createFinancialDashboard();
  createCustomerDashboard();

  const { data, error } = await barberproDB.auth.getSession();

  if (error) {
    showError("Erro ao verificar login: " + error.message);
    return;
  }

  currentUser = data.session?.user || null;

  await loadBookings();

  barberproDB.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;

    Promise.resolve().then(() => loadBookings());
  });
}

document.getElementById("search")
  ?.addEventListener("input", renderBookings);

initializeBarberPro();
