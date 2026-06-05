export const config = {
  alphaVantageApiKey: process.env.ALPHA_VANTAGE_API_KEY,
  finnhubApiKey: process.env.FINNHUB_API_KEY,
  finnhubSecret: process.env.FINNHUB_SECRET,
  adanosApiKey: process.env.ADANOS_API_KEY,
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  secUserAgent: process.env.SEC_USER_AGENT || "Stock Platform/0.1 contact@example.com",
  cronSecret: process.env.CRON_SECRET
};

export const hasSupabaseConfig = Boolean(config.supabaseUrl && config.supabaseServiceRoleKey);
