const SUPABASE_URL = "https://arthur-lp-web.github.io/Barberpro/";
const SUPABASE_KEY = "https://tmkpjqkxdfywnumijyan.supabase.co/rest/v1/";

const barberproSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

window.barberproSupabase = barberproSupabase;

console.log("BarberPro conectado ao Supabase!");