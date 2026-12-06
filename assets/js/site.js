/* Degelsame Hotel: page behaviour.
   Reads window.DEGELSAME (config.js). Nothing here pretends to send or book
   anything: the enquiry form only sends when formEndpoint is configured, and
   otherwise hands the composed message to phone, WhatsApp or email. */
(function () {
  'use strict';
  var C = window.DEGELSAME || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var digits = function (s) { return String(s || '').replace(/[^\d]/g, ''); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.remove('no-js');

  function waLink(text) {
    return 'https://wa.me/' + digits(C.whatsapp) + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function mailLink(subject, body) {
    return 'mailto:' + C.email + '?subject=' + encodeURIComponent(subject || 'Enquiry') + (body ? '&body=' + encodeURIComponent(body) : '');
  }

  /* ---- contact channels: show only what is configured ----------------- */
  $$('[data-wa]').forEach(function (a) {
    if (!digits(C.whatsapp)) { a.hidden = true; return; }
    a.href = waLink(a.getAttribute('data-wa') || "Hello, I'd like to check room availability and rates at Degelsame Hotel.");
    a.hidden = false;
  });
  $$('[data-email]').forEach(function (a) {
    if (!C.email) { a.hidden = true; return; }
    a.href = mailLink(a.getAttribute('data-email') || 'Enquiry');
    if (a.hasAttribute('data-email-text')) a.textContent = C.email;
    a.hidden = false;
  });
  $$('[data-wa-missing]').forEach(function (p) { p.hidden = !!digits(C.whatsapp); });
  $$('[data-email-missing]').forEach(function (p) { p.hidden = !!C.email; });
  $$('[data-social]').forEach(function (a) {
    var url = C.social && C.social[a.getAttribute('data-social')];
    if (!url) { a.closest('li') ? a.closest('li').hidden = true : (a.hidden = true); return; }
    a.href = url; a.hidden = false;
  });
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---- bar: solid after the hero edge, and the lit towers ------------- */
  var bar = $('.bar');
  var towers = $$('.bar .tower');
  var FLOORS = 9;
  function onScroll() {
    var y = scrollY;
    if (bar && !bar.classList.contains('bar--solid')) bar.classList.toggle('is-solid', y > 24);
    var max = document.documentElement.scrollHeight - innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 1;
    // Floor by floor: the mark lights in steps, like windows coming on.
    var lit = Math.round(p * FLOORS) / FLOORS;
    towers.forEach(function (t) { t.style.setProperty('--floors', lit.toFixed(3)); });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---- mobile menu ----------------------------------------------------- */
  var menuBtn = $('.menu-btn');
  var nav = $('.nav');
  function closeMenu() {
    if (!nav || !nav.classList.contains('is-open')) return;
    nav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Menu';
    document.body.style.overflow = '';
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = !nav.classList.contains('is-open');
      if (!open) { closeMenu(); menuBtn.focus(); return; }
      nav.classList.add('is-open');
      bar.classList.add('is-solid');
      menuBtn.setAttribute('aria-expanded', 'true');
      menuBtn.textContent = 'Close';
      document.body.style.overflow = 'hidden';
      var first = $('a', nav); if (first) first.focus();
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); } });
    matchMedia('(min-width: 981px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });
  }

  /* ---- gallery lightbox ------------------------------------------------ */
  var box = $('#lightbox');
  if (box && typeof box.showModal === 'function') {
    var items = $$('.gallery button');
    var at = 0;
    var show = function (i) {
      at = (i + items.length) % items.length;
      var img = $('img', items[at]);
      $('img', box).src = img.getAttribute('data-full') || img.src;
      $('img', box).alt = img.alt;
      $('p', box).textContent = img.closest('figure').querySelector('figcaption').textContent;
    };
    items.forEach(function (b, i) { b.addEventListener('click', function () { show(i); box.showModal(); }); });
    $('[data-prev]', box).addEventListener('click', function () { show(at - 1); });
    $('[data-next]', box).addEventListener('click', function () { show(at + 1); });
    $('[data-close]', box).addEventListener('click', function () { box.close(); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(at - 1);
      if (e.key === 'ArrowRight') show(at + 1);
    });
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  }

  /* ---- enquiry form ---------------------------------------------------- */
  var form = $('#enquiry-form');
  if (!form) return;
  var result = $('#enquiry-result');
  var type = form.elements.type;
  var stayFields = $$('[data-stay]', form);
  var submitBtn = $('button[type="submit"]', form);
  var submitLabel = C.formEndpoint ? 'Send enquiry' : 'Prepare enquiry';
  submitBtn.textContent = submitLabel;
  var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  var iso = today.toISOString().slice(0, 10);
  form.elements.arrival.min = iso;
  form.elements.departure.min = iso;

  // Prefill from links such as contact.html?type=office or ?room=vip
  var q = new URLSearchParams(location.search);
  if (q.get('type') && $('option[value="' + q.get('type') + '"]', type)) type.value = q.get('type');
  if (q.get('room') && $('option[value="' + q.get('room') + '"]', form.elements.room)) form.elements.room.value = q.get('room');

  function syncType() {
    var stay = type.value === 'stay' || type.value === 'long-stay';
    stayFields.forEach(function (f) {
      f.hidden = !stay;
      $$('input, select', f).forEach(function (i) { i.disabled = !stay; });
    });
  }
  var msgOpt = $('[data-msg-opt]', form);
  function syncMessage() {
    // The message is required when there are no dates to go on.
    if (msgOpt) msgOpt.hidden = type.value === 'office' || type.value === 'event' || type.value === 'other';
  }
  type.addEventListener('change', function () { syncType(); syncMessage(); });
  syncType();
  syncMessage();
  form.elements.arrival.addEventListener('change', function () {
    form.elements.departure.min = form.elements.arrival.value || iso;
  });

  function setErr(input, msg) {
    var err = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg || '';
  }
  function validate() {
    var ok = true, first = null;
    var check = function (input, msg) {
      if (!input || input.disabled) return;
      var bad = typeof msg === 'function' ? msg() : (!input.value.trim() ? msg : '');
      setErr(input, bad);
      if (bad) { ok = false; first = first || input; }
    };
    var f = form.elements;
    check(f.name, 'Please tell us your name.');
    check(f.arrival, function () {
      if (!f.arrival.value) return 'Choose your arrival date.';
      if (f.arrival.value < iso) return 'Arrival cannot be in the past.';
      return '';
    });
    check(f.departure, function () {
      if (!f.departure.value) return 'Choose your departure date.';
      if (f.arrival.value && f.departure.value <= f.arrival.value) return 'Departure must be after arrival.';
      return '';
    });
    check(f.guests, function () {
      var n = Number(f.guests.value);
      return (!n || n < 1 || n > 50 || Math.floor(n) !== n) ? 'Enter a number of guests from 1 to 50.' : '';
    });
    check(f.message, function () {
      return (!f.message.value.trim() && (f.type.value === 'office' || f.type.value === 'event' || f.type.value === 'other')) ? 'Tell us a little about what you need.' : '';
    });
    if (first) first.focus();
    return ok;
  }
  $$('input, select, textarea', form).forEach(function (i) {
    i.addEventListener('input', function () { if (i.getAttribute('aria-invalid') === 'true') setErr(i, ''); });
  });

  function compose() {
    var f = form.elements;
    var label = type.options[type.selectedIndex].text;
    var lines = ['Hello Degelsame Hotel,', '', 'Enquiry: ' + label, 'Name: ' + f.name.value.trim()];
    if (f.phone.value.trim()) lines.push('Phone: ' + f.phone.value.trim());
    if (!f.arrival.disabled) {
      lines.push('Arrival: ' + f.arrival.value, 'Departure: ' + f.departure.value, 'Guests: ' + f.guests.value);
      lines.push('Room: ' + f.room.options[f.room.selectedIndex].text);
    }
    if (f.message.value.trim()) lines.push('', f.message.value.trim());
    return lines.join('\n');
  }

  function showResult(html) {
    result.innerHTML = html;
    result.hidden = false;
    result.focus();
    result.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  function handoff(msg, intro) {
    var buttons = '';
    if (digits(C.whatsapp)) buttons += '<a class="btn btn--gold" href="' + esc(waLink(msg)) + '" target="_blank" rel="noopener">Send on WhatsApp</a>';
    if (C.email) buttons += '<a class="btn btn--line" href="' + esc(mailLink('Enquiry from ' + form.elements.name.value.trim(), msg)) + '">Send by email</a>';
    buttons += '<a class="btn ' + (buttons ? 'btn--line' : 'btn--gold') + '" href="tel:' + esc(C.phoneTel) + '">Call ' + esc(C.phoneDisplay) + '</a>';
    buttons += '<button type="button" class="btn btn--line" data-copy>Copy message</button>';
    showResult(
      '<h2 class="display display--sm">Your enquiry is ready</h2>' +
      '<p class="body" style="margin-top:.75rem">' + intro + '</p>' +
      '<pre>' + esc(msg) + '</pre>' +
      '<div class="btn-row">' + buttons + '</div>' +
      '<p class="form__note" role="status" data-copy-status style="margin-top:.75rem"></p>'
    );
    var copy = $('[data-copy]', result);
    copy.addEventListener('click', function () {
      var status = $('[data-copy-status]', result);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(function () { status.textContent = 'Copied. Paste it into a message to the hotel.'; },
          function () { status.textContent = 'Copy was blocked by the browser. Select the text above instead.'; });
      } else {
        status.textContent = 'Select the text above to copy it.';
      }
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) return;
    var msg = compose();
    var btn = $('button[type="submit"]', form);

    if (C.formEndpoint) {
      btn.disabled = true; btn.textContent = 'Sending…';
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      data.summary = msg;
      fetch(C.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); })
        .then(function () {
          form.reset(); syncType();
          showResult('<h2 class="display display--sm">Thank you. Your enquiry was sent.</h2><p class="body" style="margin-top:.75rem">The front desk will reply to confirm availability and rates. For anything urgent, call <a class="text-link" href="tel:' + esc(C.phoneTel) + '">' + esc(C.phoneDisplay) + '</a>.</p>');
        })
        .catch(function () {
          handoff(msg, 'We could not send your enquiry just now. Your message is below: send it another way and the front desk will reply.');
        })
        .then(function () { btn.disabled = false; btn.textContent = submitLabel; });
      return;
    }
    handoff(msg, (digits(C.whatsapp) || C.email)
      ? 'Send the message below to the front desk with one tap, or call and read it out. Nothing is booked until the hotel confirms.'
      : 'This website cannot send messages yet. Call the front desk and read out the details below, so nothing is missed. Nothing is booked until the hotel confirms.');
  });
})();
