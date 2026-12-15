// Tipi per gli import "npm:" delle funzioni del server (Deno), controllate anche da tsc tramite i test.
declare module 'npm:@supabase/supabase-js@2' {
  export * from '@supabase/supabase-js'
}
declare module 'npm:@simplewebauthn/server@13'
