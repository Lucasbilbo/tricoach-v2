const https = require('https');
const { emailsEnabled, sendAlertEmail } = require('./lib/email');
const { buildBienvenidaProHtml } = require('./lib/emails-usuario');
const { verificarFirma, decidirAccion, quedaSuscripcionViva } = require('./lib/stripe-eventos');
const { cancelacionDeEvento, htmlAviso } = require('./lib/motivos-baja');
const { supa } = require('./lib/supa');

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, stripe-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

// { ok, filas }: antes se devolvía el JSON aunque Supabase respondiera error, y un pago podía quedarse sin activar
// el Pro con un 200 a Stripe (que entonces no reintenta).
function supabasePatch(hostname, path, key, body) {
  const bodyStr = JSON.stringify(body);
  return new Promise((resolve) => {
    const options = {
      hostname,
      path,
      method: 'PATCH',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr),
        'Prefer': 'return=representation'
      }
    };
    const req = https.request(options, (r) => {
      let d = '';
      r.on('data', chunk => d += chunk);
      r.on('end', () => {
        let data = null;
        try { data = JSON.parse(d); } catch { /* sin cuerpo JSON */ }
        resolve({ ok: r.statusCode >= 200 && r.statusCode < 300, filas: Array.isArray(data) ? data.length : 0 });
      });
    });
    req.setTimeout(8000, () => { req.destroy(); resolve({ ok: false, filas: 0 }); });
    req.on('error', () => resolve({ ok: false, filas: 0 }));
    req.write(bodyStr);
    req.end();
  });
}

function supabaseGet(hostname, path, key) {
  return new Promise((resolve) => {
    const options = {
      hostname,
      path,
      method: 'GET',
      headers: {
        'apikey': key,
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      }
    };
    const req = https.request(options, (r) => {
      let d = '';
      r.on('data', chunk => d += chunk);
      r.on('end', () => {
        try { resolve(JSON.parse(d)); } catch { resolve(null); }
      });
    });
    req.on('error', () => resolve(null));
    req.end();
  });
}

function suscripcionesDeCliente(customerId) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'api.stripe.com',
      path: `/v1/subscriptions?customer=${encodeURIComponent(customerId)}&status=all&limit=100`,
      method: 'GET',
      headers: { Authorization: `Bearer ${key}` },
    }, (r) => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => {
        try { const j = JSON.parse(d); resolve(r.statusCode === 200 && Array.isArray(j.data) ? j.data : null); } catch { resolve(null); }
      });
    });
    req.setTimeout(8000, () => { req.destroy(); resolve(null); });
    req.on('error', () => resolve(null));
    req.end();
  });
}

function sendWelcomeEmail(resendKey, to, nombre) {
  const bodyStr = JSON.stringify({
    from: 'TriCoach <coach@getricoach.com>',
    to: [to],
    subject: 'Ya eres Pro en TriCoach AI',
    html: buildBienvenidaProHtml(nombre),
  });
  return new Promise((resolve) => {
    const options = {
      hostname: 'api.resend.com',
      path: '/emails',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr)
      }
    };
    const req = https.request(options, (r) => {
      let d = '';
      r.on('data', chunk => d += chunk);
      r.on('end', () => resolve({ status: r.statusCode, body: d }));
    });
    req.on('error', (e) => resolve({ status: 500, body: e.message }));
    req.write(bodyStr);
    req.end();
  });
}

// 500 → Stripe reintenta el evento durante horas. Los cambios son idempotentes, así que repetirlo es seguro.
const reintentar = () => ({ statusCode: 500, headers: CORS, body: JSON.stringify({ error: 'No se pudo guardar; reintentar' }) });

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };

  const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = event.headers['stripe-signature'];

  if (!verificarFirma(event.body || '', signature, WEBHOOK_SECRET)) {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'Firma inválida' }) };
  }

  let stripeEvent;
  try {
    stripeEvent = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'JSON inválido' }) };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_KEY;
  const hostname = new URL(supabaseUrl).hostname;

  console.log('[Stripe] Evento recibido:', stripeEvent.type);

  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data?.object;
    const userId = session?.metadata?.userId;
    const customerId = session?.customer;
    const customerEmail = session?.customer_email || session?.customer_details?.email;

    if (userId) {
      const patchResult = await supabasePatch(
        hostname,
        `/rest/v1/profiles?id=eq.${userId}`,
        supabaseKey,
        { plan: 'pro', stripe_customer_id: customerId || null }
      );
      if (!patchResult.ok || patchResult.filas === 0) {
        console.error('[Stripe] FALLO activación Pro para userId:', userId);
        await sendAlertEmail(
          '⚠️ TriCoach: alguien ha pagado y no se ha activado su Pro',
          `<p>Stripe ha confirmado un pago, pero no se ha podido activar Pro en el perfil <code>${String(userId).replace(/[^a-z0-9-]/gi, '')}</code>. Stripe lo reintentará solo. Si este aviso se repite, actívalo a mano en Supabase (<code>plan = 'pro'</code>).</p>`
        );
        return reintentar();
      }

      const RESEND_KEY = process.env.RESEND_API_KEY;
      if (RESEND_KEY && customerEmail && emailsEnabled()) {
        try {
          const profiles = await supabaseGet(
            hostname,
            `/rest/v1/profiles?id=eq.${userId}&select=nombre`,
            supabaseKey
          );
          const nombre = Array.isArray(profiles) ? profiles[0]?.nombre : null;

          const emailResult = await sendWelcomeEmail(RESEND_KEY, customerEmail, nombre);
          if (emailResult.status < 300) {
            console.log('[Stripe] Email de bienvenida enviado');
          } else {
            console.error('[Stripe] FALLO email — status:', emailResult.status);
          }
        } catch (emailErr) {
          console.error('[Stripe] FALLO email — excepción:', emailErr.message);
          // El error de email NO bloquea la activación Pro
        }
      } else {
        console.warn('[stripe-webhook] Email omitido — RESEND_KEY:', !!RESEND_KEY, '| tiene email:', !!customerEmail, '| emailsActivos:', emailsEnabled());
      }
    }
  }

  // Motivo que el cliente contesta en el portal de Stripe al cancelar: se guarda una vez por suscripción y se avisa a Lucas.
  const cancelacion = cancelacionDeEvento(stripeEvent);
  if (cancelacion) {
    try {
      const perfil = cancelacion.customerId
        ? await supa('GET', `profiles?stripe_customer_id=eq.${encodeURIComponent(cancelacion.customerId)}&select=id&limit=1`)
        : null;
      const r = await supa('POST', 'motivos_baja', {
        user_id: perfil?.ok && perfil.data?.[0]?.id ? perfil.data[0].id : null,
        origen: 'stripe', motivo: cancelacion.motivo, comentario: cancelacion.comentario,
        stripe_subscription_id: cancelacion.subscriptionId,
      });
      if (r.ok) {
        await sendAlertEmail('TriCoach: motivo de una cancelación', htmlAviso({ origen: 'stripe', ...cancelacion }));
      } else if (r.status !== 409) { // 409 = ya registrada por un evento anterior
        console.error('[Stripe] No se pudo guardar el motivo de baja — status:', r.status);
      }
    } catch (e) {
      console.error('[Stripe] Fallo guardando el motivo de baja:', e.message); // nunca bloquea el webhook
    }
  }

  const decision = decidirAccion(stripeEvent);
  const idCliente = decision.customerId ? encodeURIComponent(decision.customerId) : null;

  if (decision.accion === 'reactivar' && idCliente) {
    // 0 filas es normal aquí: este evento puede llegar antes que checkout.session.completed.
    const r = await supabasePatch(hostname, `/rest/v1/profiles?stripe_customer_id=eq.${idCliente}`, supabaseKey, { plan: 'pro' });
    if (!r.ok) return reintentar();
  }

  if (decision.accion === 'revisar_baja' && idCliente) {
    // Un cliente puede tener varias suscripciones: solo se baja a Free si no queda ninguna viva.
    // Si Stripe no responde, NO se baja (mejor un Pro de más que quitar un servicio pagado) y se avisa.
    const subs = await suscripcionesDeCliente(decision.customerId);
    if (subs === null) {
      console.error('[Stripe] No se pudo comprobar las suscripciones de', decision.customerId);
      await sendAlertEmail('⚠️ TriCoach: baja de suscripción sin verificar', `<p>Stripe notificó el fin de una suscripción del cliente <code>${decision.customerId}</code>, pero no se pudo consultar su estado. No se ha cambiado su plan. Revísalo a mano.</p>`);
    } else if (!quedaSuscripcionViva(subs)) {
      const r = await supabasePatch(hostname, `/rest/v1/profiles?stripe_customer_id=eq.${idCliente}`, supabaseKey, { plan: 'free' });
      if (!r.ok) return reintentar();
    }
  }

  if (decision.accion === 'avisar_pago') {
    console.error('[Stripe] Cobro fallido — cliente:', decision.customerId, '| intento:', decision.intento);
    await sendAlertEmail(
      '⚠️ TriCoach: ha fallado un cobro',
      `<p>Ha fallado el cobro de una suscripción${decision.importe !== null ? ` (${decision.importe.toFixed(2)} €)` : ''}${decision.email ? ` de <b>${String(decision.email).replace(/</g, '&lt;')}</b>` : ''}. Intento nº ${decision.intento || '?'}.</p>
       <p>Stripe reintentará según tu configuración. Su plan no se cambia hasta que la suscripción termine. Cliente: <code>${decision.customerId}</code>.</p>`
    );
  }

  return {
    statusCode: 200,
    headers: { ...CORS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ received: true })
  };
};
