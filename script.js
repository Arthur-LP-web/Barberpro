
const form = document.getElementById("bookingForm");
const bookingList = document.getElementById("bookingList");

let bookings = JSON.parse(localStorage.getItem("barberBookings")) || [];

const prices = {
  "Corte de cabelo": 35,
  "Barba": 25,
  "Corte + Barba": 50,
  "Sobrancelha": 15
};

const today = new Date();
document.getElementById("today").textContent =
  today.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });

document.getElementById("date").min =
  today.toISOString().split("T")[0];

function saveBookings() {
  localStorage.setItem("barberBookings", JSON.stringify(bookings));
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
  .reduce((sum, b) => sum + (prices[b.service] || 0), 0);

document.getElementById("revenue").textContent =
  revenue.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });

  document.getElementById("count").textContent = `${total} registros`;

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
    .some(value => String(value).toLowerCase().includes(searchTerm))
);

if (filteredBookings.length === 0) {
  bookingList.innerHTML =
    '<p class="empty">Nenhum agendamento encontrado.</p>';
  return;
}

filteredBookings
    .slice()
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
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
      status.style.color = booking.completed ? "#70d69a" : "#d8aa54";

      info.append(name, details, document.createElement("br"), status);

      const actions = document.createElement("div");
      actions.className = "actions";

      if (!booking.completed) {
        const doneButton = document.createElement("button");
        doneButton.className = "done";
        doneButton.textContent = "Concluir";
        doneButton.addEventListener("click", () => {
          booking.completed = true;
          saveBookings();
          renderBookings();
        });
        actions.appendChild(doneButton);
      }

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete";
      deleteButton.textContent = "Excluir";
      deleteButton.addEventListener("click", () => {
        if (confirm("Deseja excluir este agendamento?")) {
          bookings = bookings.filter(b => b.id !== booking.id);
          saveBookings();
          renderBookings();
        }
      });

      actions.appendChild(deleteButton);
      item.append(info, actions);
      bookingList.appendChild(item);
    });
}

form.addEventListener("submit", event => {
  event.preventDefault();

  const client = document.getElementById("client").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const service = document.getElementById("service").value;
  const date = document.getElementById("date").value;
  const time = document.getElementById("time").value;

  if (!client || !phone || !service || !date || !time) {
    alert("Preencha todos os campos.");
    return;
  }

  if (date < today.toISOString().split("T")[0]) {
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

  bookings.push({
    id: Date.now().toString(),
    client,
    phone,
    service,
    date,
    time,
    completed: false
  });

  saveBookings();
  renderBookings();
  form.reset();

  document.getElementById("date").min =
    today.toISOString().split("T")[0];

  alert("Agendamento cadastrado com sucesso!");
});

renderBookings();
document.getElementById("search").addEventListener("input", renderBookings);