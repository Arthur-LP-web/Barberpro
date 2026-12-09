const form = document.getElementById("bookingForm");
const bookingList = document.getElementById("bookingList");

// Usa o cliente já criado em supabase.js
const barberproDB = window.barberproSupabase;

let bookings = [];
let currentUser = null;
let loading = false;

// Preços dos serviços
const prices = {
  "Corte de cabelo": 35,
  "Barba": 25,
  "Corte + Barba": 50,
  "Sobrancelha": 15
};

// Data atual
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

if (dateInput) {
  dateInput.min = todayString;
}

// Formatação de dinheiro
function formatMoney(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

// Exibição de erros
function showError(message) {
  console.error(message);
  alert("Erro: " + message);
}

// Cria o painel financeiro automaticamente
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

      #financialDashboard .history-item {
        align-items: flex-start;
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

// Atualiza o painel financeiro
function renderFinancialDashboard() {
  const completedBookings = bookings.filter(b => b.completed);

  const completedToday = completedBookings.filter(
    b => b.date === todayString
  );

  const completedThisMonth = completedBookings.filter(
    b => b.date && b.date.startsWith(currentMonth)
  );

  const dailyRevenue = completedToday.reduce(
    (sum, b) => sum + Number(b.price || 0),
    0
  );

  const monthlyRevenue = completedThisMonth.reduce(
    (sum, b) => sum + Number(b.price || 0),
    0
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

// Atualiza os agendamentos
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

// Busca os agendamentos no Supabase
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

// Concluir ou atualizar agendamento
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

// Excluir agendamento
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

// Criar novo agendamento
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

// Inicialização do BarberPro
async function initializeBarberPro() {
  if (!barberproDB) {
    showError("Cliente Supabase não encontrado. Confira supabase.js.");
    return;
  }

  createFinancialDashboard();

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

// Pesquisa de agendamentos
document.getElementById("search")
  ?.addEventListener("input", renderBookings);

// Inicia o sistema
initializeBarberPro();
