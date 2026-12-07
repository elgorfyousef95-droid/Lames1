async function loadSDK(){const sources=['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm','https://esm.sh/@supabase/supabase-js@2'];let last;for(const src of sources){try{const mod=await import(src);if(mod.createClient)return mod.createClient}catch(e){last=e}}throw last||new Error('تعذر تحميل مكتبة الاتصال');}
const createClient=await loadSDK();
export const SUPABASE_URL='https://gjtgvczvclfwvlvcquxh.supabase.co';
export const SUPABASE_KEY='sb_publishable_4DVTUZ-xTlqU2GpFvpb7lw_g-Kxomd4';
export const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true,storage:window.localStorage},global:{headers:{'X-Client-Info':'lames-rebuilt-web'}},db:{schema:'public'}});