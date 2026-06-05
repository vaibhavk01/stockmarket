import { hasSupabaseConfig } from "@/lib/config";
import { localStore } from "@/lib/storage/local-store";
import { supabaseStore } from "@/lib/storage/supabase-store";

export const store = hasSupabaseConfig ? supabaseStore : localStore;
