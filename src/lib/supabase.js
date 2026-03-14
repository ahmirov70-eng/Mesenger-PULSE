import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Supabase URL and Anon Key are required in .env file.");
}

const tabId = typeof window !== 'undefined' ? (sessionStorage.getItem('pulse_tab_id') || Math.random().toString(36).substring(7)) : 'server';
if (typeof window !== 'undefined') sessionStorage.setItem('pulse_tab_id', tabId);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storageKey: `pulse-auth-${tabId}`,
        storage: typeof window !== 'undefined' ? window.sessionStorage : null,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
    },
    realtime: {
        params: {
            eventsPerSecond: 20
        }
    }
});
