// ==========================================================
// SETTINGS FILE — fill these 3 lines, then save.
// Find the first two in Supabase: Project Settings → API
//   SUPABASE_URL      = "Project URL"
//   SUPABASE_ANON_KEY = "anon / public" key  (NEVER use the "service_role" key here)
// ==========================================================
const SUPABASE_URL = 'https://vstmwgxsbmujbsjuqhvy.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZzdG13Z3hzYm11amJzanVxaHZ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1OTQ1MzYsImV4cCI6MjEwMTE3MDUzNn0.LqjJ9EGehtbvmhQey56Gb2yTg-JBnuOBW78UFq-X95w';

// Users log in with a phone number; behind the scenes it becomes  phone@this-domain.
// If you ALREADY had users before, keep the same domain you used before. Otherwise leave as is.
const PHONE_EMAIL_DOMAIN = 'sales-app.com';
