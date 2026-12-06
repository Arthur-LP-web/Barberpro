
document.addEventListener("DOMContentLoaded", async () => {
  const supabase = window.barberproSupabase;

  if (!supabase) {
    console.error("Supabase não foi inicializado.");
    return;
  }

  // Cria a área de cadastro e login
  const panel = document.createElement("section");
  panel.id = "auth-panel";
  panel.innerHTML = `
    <div class="auth-card">
      <h2>Conta BarberPro</h2>
      <p id="auth-message">Entre ou crie sua conta para continuar.</p>

      <form id="auth-form">
        <label for="auth-email">E-mail</label>
        <input
          id="auth-email"
          type="email"
          placeholder="seu@email.com"
          autocomplete="email"
          required
        >

        <label for="auth-password">Senha</label>
        <input
          id="auth-password"
          type="password"
          placeholder="Mínimo de 6 caracteres"
          autocomplete="current-password"
          minlength="6"
          required
        >

        <button type="submit" id="login-button">Entrar</button>
        <button type="button" id="signup-button">Criar conta</button>
        <button type="button" id="logout-button" hidden>Sair da conta</button>
      </form>

      <p id="auth-user"></p>
    </div>
  `;

  document.body.prepend(panel);

  // Estilo da área de autenticação
  const style = document.createElement("style");
  style.textContent = `
    #auth-panel {
      padding: 24px;
      background: #111;
      color: white;
      font-family: Arial, sans-serif;
    }

    .auth-card {
      max-width: 420px;
      margin: auto;
      padding: 24px;
      border: 1px solid #b88a35;
      border-radius: 12px;
      background: #1b1b1b;
    }

    .auth-card h2 {
      color: #d6aa55;
      margin-top: 0;
    }

    .auth-card label {
      display: block;
      margin: 14px 0 6px;
    }

    .auth-card input {
      box-sizing: border-box;
      width: 100%;
      padding: 12px;
      border-radius: 6px;
      border: 1px solid #777;
      background: #fff;
      color: #111;
    }

    .auth-card button {
      width: 100%;
      padding: 12px;
      margin-top: 12px;
      border: 0;
      border-radius: 6px;
      cursor: pointer;
      background: #c69a45;
      color: #111;
      font-weight: bold;
    }

    .auth-card button:disabled {
      opacity: 0.6;
      cursor: wait;
    }
  `;
  document.head.appendChild(style);

  const form = document.getElementById("auth-form");
  const emailInput = document.getElementById("auth-email");
  const passwordInput = document.getElementById("auth-password");
  const message = document.getElementById("auth-message");
  const userLabel = document.getElementById("auth-user");
  const loginButton = document.getElementById("login-button");
  const signupButton = document.getElementById("signup-button");
  const logoutButton = document.getElementById("logout-button");

  function showMessage(text) {
    message.textContent = text;
  }

  function showSession(session) {
    if (session) {
      userLabel.textContent = "Conectado como: " + session.user.email;
      loginButton.hidden = true;
      signupButton.hidden = true;
      logoutButton.hidden = false;
      showMessage("Login realizado com sucesso!");
    } else {
      userLabel.textContent = "";
      loginButton.hidden = false;
      signupButton.hidden = false;
      logoutButton.hidden = true;
      showMessage("Entre ou crie sua conta para continuar.");
    }
  }

  // Login
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginButton.disabled = true;
    showMessage("Entrando...");

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailInput.value.trim(),
      password: passwordInput.value
    });

    loginButton.disabled = false;

    if (error) {
      showMessage("Erro no login: " + error.message);
      return;
    }

    showSession(data.session);
  });

  // Cadastro
  signupButton.addEventListener("click", async () => {
    signupButton.disabled = true;
    showMessage("Criando sua conta...");

    const { data, error } = await supabase.auth.signUp({
      email: emailInput.value.trim(),
      password: passwordInput.value
    });

    signupButton.disabled = false;

    if (error) {
      showMessage("Erro no cadastro: " + error.message);
      return;
    }

    if (data.session) {
      showSession(data.session);
    } else {
      showMessage(
        "Cadastro iniciado! Confira seu e-mail para confirmar a conta."
      );
    }
  });

  // Sair
  logoutButton.addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      showMessage("Erro ao sair: " + error.message);
      return;
    }

    showSession(null);
  });

  // Recupera a sessão salva no navegador
  const { data: sessionData, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) {
    showMessage("Erro ao verificar sessão: " + sessionError.message);
  } else {
    showSession(sessionData.session);
  }

  // Atualiza a interface quando o estado de autenticação mudar
  supabase.auth.onAuthStateChange((_event, session) => {
    showSession(session);
  });
});
