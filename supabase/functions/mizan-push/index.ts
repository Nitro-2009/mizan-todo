// Mizan — fon bildirishnomalari (Web Push) uchun Supabase Edge Function.
//
// action = "sync"        — qurilma obunasini va kelgusi eslatmalar ro'yxatini saqlaydi
// action = "unsubscribe" — qurilmani o'chiradi
// action = "dispatch"    — (pg_cron har daqiqada chaqiradi) vaqti kelgan eslatmalarni yuboradi
//
// Kerakli secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET
// (SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY avtomatik mavjud)

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') || 'mailto:admin@example.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!
);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const MAX_REMINDERS = 400;
const MAX_AHEAD_MS = 9 * 24 * 60 * 60 * 1000;
const SEND_WINDOW_MS = 15 * 60 * 1000;

const clip = (v: unknown, n: number) => String(v ?? '').slice(0, n);

type Reminder = { id: string; at: string; payload: Record<string, unknown> };

async function handleSync(body: any) {
  const sub = body?.subscription;
  const endpoint: string = sub?.endpoint;
  if (!endpoint || !/^https:\/\//.test(endpoint) || !sub?.keys?.p256dh || !sub?.keys?.auth) {
    return json({ error: 'invalid subscription' }, 400);
  }

  const now = Date.now();
  const reminders: Reminder[] = (Array.isArray(body.reminders) ? body.reminders : [])
    .slice(0, MAX_REMINDERS)
    .filter((r: Reminder) => {
      const t = Date.parse(r?.at);
      return r?.id && Number.isFinite(t) && t > now - 60_000 && t < now + MAX_AHEAD_MS;
    });

  const { error: devErr } = await supabase.from('mizan_push_devices').upsert({
    endpoint,
    subscription: { endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
    updated_at: new Date().toISOString(),
  });
  if (devErr) return json({ error: devErr.message }, 500);

  // Ro'yxatda endi yo'q (o'chirilgan / vaqti o'zgargan) yuborilmagan eslatmalarni olib tashlash
  const { data: existing, error: exErr } = await supabase
    .from('mizan_push_queue')
    .select('reminder_id')
    .eq('endpoint', endpoint)
    .is('sent_at', null);
  if (exErr) return json({ error: exErr.message }, 500);

  const keep = new Set(reminders.map((r) => clip(r.id, 200)));
  const stale = (existing || []).map((r) => r.reminder_id).filter((id) => !keep.has(id));
  for (let i = 0; i < stale.length; i += 100) {
    await supabase
      .from('mizan_push_queue')
      .delete()
      .eq('endpoint', endpoint)
      .in('reminder_id', stale.slice(i, i + 100));
  }

  if (reminders.length) {
    const rows = reminders.map((r) => {
      const p = r.payload || {};
      return {
        endpoint,
        reminder_id: clip(r.id, 200),
        fire_at: new Date(Date.parse(r.at)).toISOString(),
        payload: {
          title: clip(p.title, 120),
          body: clip(p.body, 400),
          url: clip(p.url, 200),
          tag: clip(p.tag, 80),
          kind: clip(p.kind, 20),
          refId: clip(p.refId, 120),
          id: clip(p.id, 200),
          at: Number(p.at) || Date.parse(r.at),
        },
      };
    });
    // sent_at ustuni yuborilmaydi — allaqachon yuborilganlar qayta yuborilmaydi
    const { error } = await supabase
      .from('mizan_push_queue')
      .upsert(rows, { onConflict: 'endpoint,reminder_id' });
    if (error) return json({ error: error.message }, 500);
  }

  return json({ ok: true, scheduled: reminders.length });
}

async function handleUnsubscribe(body: any) {
  const endpoint = body?.endpoint;
  if (!endpoint) return json({ error: 'endpoint required' }, 400);
  await supabase.from('mizan_push_devices').delete().eq('endpoint', endpoint);
  return json({ ok: true });
}

async function handleDispatch(req: Request) {
  const secret = Deno.env.get('CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    return json({ error: 'forbidden' }, 403);
  }

  const now = new Date();
  const { data: due, error } = await supabase
    .from('mizan_push_queue')
    .select('endpoint, reminder_id, payload, mizan_push_devices(subscription)')
    .is('sent_at', null)
    .lte('fire_at', now.toISOString())
    .gte('fire_at', new Date(now.getTime() - SEND_WINDOW_MS).toISOString())
    .order('fire_at')
    .limit(500);
  if (error) return json({ error: error.message }, 500);

  let sent = 0;
  const deadEndpoints = new Set<string>();

  for (const row of due || []) {
    // Avval "yuborildi" deb belgilaymiz — parallel chaqiruvda ikki marta ketmasligi uchun
    const { data: claimed } = await supabase
      .from('mizan_push_queue')
      .update({ sent_at: now.toISOString() })
      .eq('endpoint', row.endpoint)
      .eq('reminder_id', row.reminder_id)
      .is('sent_at', null)
      .select('reminder_id');
    if (!claimed?.length) continue;

    const device = Array.isArray(row.mizan_push_devices)
      ? row.mizan_push_devices[0]
      : row.mizan_push_devices;
    if (!device?.subscription || deadEndpoints.has(row.endpoint)) continue;

    try {
      await webpush.sendNotification(device.subscription, JSON.stringify(row.payload), {
        TTL: 60 * 60,
        urgency: 'high',
        topic: String(row.payload?.tag || 'mizan').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || undefined,
      });
      sent += 1;
    } catch (err: any) {
      const code = err?.statusCode;
      if (code === 404 || code === 410) deadEndpoints.add(row.endpoint);
      console.error('push failed', code, err?.body || err?.message);
    }
  }

  for (const endpoint of deadEndpoints) {
    await supabase.from('mizan_push_devices').delete().eq('endpoint', endpoint);
  }

  // Eski yozuvlarni tozalash
  await supabase
    .from('mizan_push_queue')
    .delete()
    .lt('fire_at', new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString());

  return json({ ok: true, due: due?.length || 0, sent, removed: deadEndpoints.size });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const body = await req.json().catch(() => ({}));
  try {
    switch (body?.action) {
      case 'sync':
        return await handleSync(body);
      case 'unsubscribe':
        return await handleUnsubscribe(body);
      case 'dispatch':
        return await handleDispatch(req);
      default:
        return json({ error: 'unknown action' }, 400);
    }
  } catch (err) {
    console.error(err);
    return json({ error: String((err as Error)?.message || err) }, 500);
  }
});
