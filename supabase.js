const SUPABASE_URL = "https://tmkpjqkxdfywnumijyan.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_r4y2n2lP6pmHCdr-Wcs32w_7SOpgpBn";

const barberproSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

window.barberproSupabase = barberproSupabase;

console.log("BarberPro conectado ao Supabase!");