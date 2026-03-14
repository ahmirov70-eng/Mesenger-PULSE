
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testSearch() {
    const cleanQuery = 'ahmirov72@gmail.com';
    const pattern = `%${cleanQuery}%`;
    let filter = `username.ilike."${pattern}",email.ilike."${pattern}",full_name.ilike."${pattern}"`;

    if (cleanQuery.includes('@') && cleanQuery.includes('.')) {
        filter = `email.eq."${cleanQuery}",` + filter;
    }

    console.log("Filter:", filter);

    const { data, error } = await supabase
        .from('profiles')
        .select('id, username, email, avatar_url, full_name, bio')
        .or(filter)
        .limit(20);

    if (error) {
        console.error("Error:", error);
    } else {
        console.log("Results:", data);
    }
}

testSearch();
