/* paystack.js — card / M-Pesa checkout via Paystack Inline.
 *
 * Loads Paystack's inline script on demand and opens the popup with the right
 * amount, currency and the buyer's email. On success it hands back the
 * transaction reference, which the page records as a pending payment
 * (method = 'paystack') for the admin to verify and approve — same manual
 * flow as M-Pesa and card today. No secret key is ever used client-side.
 *
 * The public key lives in lms.js CONFIG.paystackKey. While it is blank, the
 * "Pay with Paystack" buttons stay hidden, so nothing changes until a key is set.
 */
(function () {
  var SRC = 'https://js.paystack.co/v2/inline.js';
  var loading;
  function load() {
    return loading || (loading = new Promise(function (res, rej) {
      if (window.PaystackPop) return res();
      var s = document.createElement('script');
      s.src = SRC; s.async = true;
      s.onload = function () { window.PaystackPop ? res() : rej(new Error('Paystack didn’t load.')); };
      s.onerror = function () { loading = null; rej(new Error('Could not reach Paystack. Check your connection.')); };
      document.head.appendChild(s);
    }));
  }

  function key() { return (window.LMS && LMS.paystackKey) || ''; }
  function enabled() { return !!key(); }

  // A short, unique reference we can trace in the Paystack dashboard.
  function makeRef(tag) {
    var r = (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).toUpperCase();
    return ('TW-' + (tag ? tag.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) + '-' : '') + r).slice(0, 50);
  }

  /* pay(opts):
   *   amountKES            : price in KES (whole units) — charges are always in KES
   *                          (Kenyan Paystack accounts settle in KES; USD is display-only)
   *   amountUSD            : ignored for charging; kept for callers that still pass it
   *   email                : buyer email (defaults to LMS.email)
   *   tag                  : short label woven into the reference (e.g. a slug)
   *   label                : human product name shown on the Paystack receipt &
   *                          dashboard (added as a metadata custom_field "Item")
   *   metadata             : object stored on the Paystack transaction
   *   plan                 : a Paystack Plan code — starts a subscription and
   *                          lets the plan set the amount (for memberships)
   *   onSuccess(reference) : called with the reference after a successful charge
   *   onCancel()           : called if the buyer closes the popup
   */
  async function pay(opts) {
    if (!enabled()) throw new Error('Paystack isn’t switched on yet.');
    await load();
    var email = opts.email || (window.LMS && LMS.email) || '';
    if (!email) throw new Error('Please sign in so we can email your receipt.');
    var ref = opts.reference || makeRef(opts.tag);
    // A readable product name on the Paystack receipt/dashboard, via a custom_field.
    var meta = opts.metadata || {};
    if (opts.label) {
      var cf = Array.isArray(meta.custom_fields) ? meta.custom_fields.slice() : [];
      cf.push({ display_name: 'Item', variable_name: 'item', value: String(opts.label).slice(0, 120) });
      meta = Object.assign({}, meta, { custom_fields: cf });
    }
    var tx = {
      key: key(),
      email: email,
      reference: ref,
      metadata: meta,
      onSuccess: function (tx) { if (opts.onSuccess) opts.onSuccess((tx && (tx.reference || tx.trxref)) || ref, tx); },
      onCancel: function () { if (opts.onCancel) opts.onCancel(); },
    };
    if (opts.plan) {
      // A subscription: the plan fixes the amount and the billing cycle.
      tx.plan = opts.plan;
    } else {
      // Paystack (Kenya) settles in KES only — the on-site USD toggle is for
      // display, so always charge the KES amount. Overseas cards still work;
      // the buyer's own bank converts from KES at their FX rate.
      var whole = opts.amountKES;
      if (!whole || whole <= 0) throw new Error('This item has no KES price set.');
      tx.amount = Math.round(whole * 100);   // Paystack takes the smallest unit (KES cents)
      tx.currency = 'KES';
      // Explicitly request M-Pesa (mobile money) alongside card so the popup
      // offers the STK push, not only card. Paystack still shows only the
      // channels enabled on the account, so this can't surface a disabled one —
      // it just stops a card-first dashboard default from hiding M-Pesa.
      tx.channels = opts.channels || ['mobile_money', 'card', 'bank', 'ussd'];
    }
    // A subscription (plan) renews by card token, so leave its channels to the
    // account default; only one-off charges force the mobile-money option above.
    if (opts.plan && opts.channels) tx.channels = opts.channels;
    new window.PaystackPop().newTransaction(tx);
    return ref;
  }

  window.TWPaystack = { pay: pay, enabled: enabled, makeRef: makeRef };
})();
