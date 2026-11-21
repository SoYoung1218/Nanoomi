import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (request: Request) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
  };
  const reply = (status: number, body: object) => new Response(JSON.stringify(body), {status, headers});
  if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
  if (request.method !== 'POST') return reply(405, {error: 'Method not allowed'});
  const authorization = request.headers.get('Authorization');
  if (!authorization?.startsWith('Bearer ')) return reply(401, {error: 'Authentication required'});
  try {
    const body = await request.json();
    if (body.confirmation !== 'DELETE_MY_ACCOUNT') return reply(400, {error: 'Confirmation required'});
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: {autoRefreshToken: false, persistSession: false},
    });
    const {data, error} = await client.auth.getUser(authorization.slice(7));
    if (error || !data.user) return reply(401, {error: 'Invalid session'});
    // Only the authenticated account can be deleted. Profiles cascade via the FK.
    const {error: deletionError} = await client.auth.admin.deleteUser(data.user.id);
    if (deletionError) return reply(500, {error: 'Unable to delete account'});
    return reply(200, {deleted: true});
  } catch {
    return reply(400, {error: 'Invalid request'});
  }
});
