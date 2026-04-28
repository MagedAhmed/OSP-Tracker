import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://voxwfziqthdbndnunjpm.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_YMV8nmIp5vrfWQmtoCjRPg_CO1K22Z8'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
