import { createClient } from 'npm:@supabase/supabase-js@2';

// Called only by the private Cron job; never expose the cleanup secret to the app.
Deno.serve(async (request: Request) => {
  const reply = (status: number, body: object) => new Response(JSON.stringify(body), {
    status, headers: {'Content-Type': 'application/json'},
  });
  if (request.method !== 'POST') return reply(405, {error: 'Method not allowed'});
  const secret = Deno.env.get('NANUMI_CLEANUP_SECRET');
  if (!secret || request.headers.get('x-cleanup-secret') !== secret) return reply(401, {error: 'Unauthorized'});
  const project = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!project || !key) return reply(503, {error: 'Cleanup is not configured'});
  const client = createClient(project, key, {auth: {persistSession: false, autoRefreshToken: false}});
  try {
    const {data: deleted, error: purgeError} = await client.rpc('nanumi_purge_ended_giveaways', {batch_size: 100});
    if (purgeError) throw purgeError;
    const {data: queue, error: queueError} = await client.from('nanumi_deleted_giveaway_photos')
      .select('*').order('queued_at').limit(100);
    if (queueError) throw queueError;
    let cleaned = 0;
    for (const row of queue || []) {
      const paths = new Set<string>();
      const expected = new URL(project);
      const prefix = '/storage/v1/object/public/nanumi-giveaways/';
      for (const value of row.urls || []) {
        if (typeof value !== 'string' || !value) continue;
        try {
          const url = new URL(value);
          if (url.origin !== expected.origin || !url.pathname.startsWith(prefix)) continue;
          const path = decodeURIComponent(url.pathname.slice(prefix.length));
          // Never remove another owner's files or a shared public asset.
          if (row.owner_id && path.startsWith(row.owner_id + '/')) paths.add(path);
        } catch { /* External references are never deleted. */ }
      }
      if (paths.size) {
        const {error} = await client.storage.from('nanumi-giveaways').remove([...paths]);
        if (error) throw error; // Retain the queue row to retry on the next invocation.
      }
      const {error} = await client.from('nanumi_deleted_giveaway_photos').delete().eq('giveaway_id', row.giveaway_id);
      if (error) throw error;
      cleaned++;
    }
    return reply(200, {deleted, photosCleaned: cleaned});
  } catch {
    return reply(503, {error: 'Cleanup failed; pending photos will be retried'});
  }
});
