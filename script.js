
const form = document.getElementById("bookingForm");
const bookingList = document.getElementById("bookingList");

// Usa o cliente já criado em supabase.js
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

const today = new Date();

const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

document.getElementById("today").textContent =
  today.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });

document.getElementById("date").min = todayString;

function showError(message) {
  console.error(message);
  alert("Erro: " + message);
}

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
    revenue.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

  document.getElementById("count").textContent =
    `${total} registros`;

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

      info.append(name, details, document.createElement("br"), status);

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

  bookings = data.map(row => ({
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

async function initializeBarberPro() {
  if (!barberproDB) {
    showError("Cliente Supabase não encontrado. Confira supabase.js.");
    return;
  }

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
  .addEventListener("input", renderBookings);

initializeBarberPro();
