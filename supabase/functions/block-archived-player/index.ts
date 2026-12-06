import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: object) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (request.method !== 'POST') return reply(405, { error: 'Gebruik POST' });
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return reply(500, { error: 'Accountbeheer is niet beschikbaar' });
  try {
    const body = await request.json();
    const token = typeof body.access_token === 'string' ? body.access_token : request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) return reply(401, { error: 'Log eerst in' });
    const caller = createClient(url, anon, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: identity, error: identityError } = await caller.auth.getUser(token);
    if (identityError || !identity.user) return reply(401, { error: 'Log opnieuw in' });
    const { data: allowed, error: roleError } = await caller.rpc('has_role', { _user_id: identity.user.id, _role: 'superuser' });
    if (roleError || allowed !== true) return reply(403, { error: 'Alleen beheerders mogen accounts blokkeren' });
    if (!Number.isInteger(body.player_id)) return reply(400, { error: 'Kies een speler' });
    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: player, error: playerError } = await admin.from('players')
      .select('id, user_id, archived_at').eq('id', body.player_id).single();
    if (playerError || !player) return reply(404, { error: 'Speler niet gevonden' });
    if (!player.archived_at) return reply(409, { error: 'Archiveer de speler eerst' });
    if (!player.user_id) return reply(409, { error: 'Deze speler heeft geen gekoppeld account' });
    if (player.user_id === identity.user.id) return reply(409, { error: 'Je kunt je eigen account niet blokkeren' });
    const { error: banError } = await admin.auth.admin.updateUserById(player.user_id, { ban_duration: '876000h' });
    if (banError) return reply(502, { error: 'Het blokkeren van de inlog is niet gelukt' });
    const { data: account, error: accountError } = await admin.auth.admin.getUserById(player.user_id);
    if (accountError || !account.user?.banned_until || new Date(account.user.banned_until) <= new Date()) {
      return reply(502, { error: 'De inlogblokkering kon niet worden bevestigd' });
    }
    return reply(200, { player_id: player.id, blocked: true });
  } catch {
    return reply(400, { error: 'Ongeldig verzoek' });
  }
});