/* Finology Nexus site script: header, mobile menu, reveal, tabs, forms */
(function () {
  var h = document.getElementById('fnx-h');
  if (h) {
    var f = function () { h.classList.toggle('scrolled', window.scrollY > 10); };
    f(); window.addEventListener('scroll', f, { passive: true });
    var b = h.querySelector('.fnx-burger'), p = document.getElementById('fnx-panel');
    if (b && p) {
      b.addEventListener('click', function () {
        var o = p.classList.toggle('open'); b.setAttribute('aria-expanded', o ? 'true' : 'false'); h.classList.add('scrolled');
      });
      p.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { p.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); }); });
    }
  }

  // reveal on scroll
  var els = document.querySelectorAll('.rv');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .1, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  // tabs: <div class="tabs" data-tabs="name"><button data-tab="us">  +  <div class="tabp" data-panel="us">
  document.querySelectorAll('[data-tabs]').forEach(function (t) {
    var name = t.getAttribute('data-tabs'), btns = t.querySelectorAll('[data-tab]');
    function sel(k) {
      btns.forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-tab') === k ? 'true' : 'false'); });
      document.querySelectorAll('[data-group="' + name + '"]').forEach(function (pn) { pn.classList.toggle('on', pn.getAttribute('data-panel') === k); });
    }
    btns.forEach(function (x) { x.addEventListener('click', function () { sel(x.getAttribute('data-tab')); }); });
    var q = new URLSearchParams(location.search).get(name);
    if (q && t.querySelector('[data-tab="' + q + '"]')) sel(q);
  });

  // forms -> Supabase contact_submissions + email alert, mailto fallback
  document.querySelectorAll('form[data-fn-form]').forEach(function (form) {
    var st = form.querySelector('.status'), btn = form.querySelector('button[type=submit]');
    function show(m, ok) { if (st) { st.textContent = m; st.className = 'status ' + (ok ? 'ok' : 'err'); } }
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      if (fd.get('website')) return;
      var name = (fd.get('name') || '').trim(), email = (fd.get('email') || '').trim(), country = fd.get('country');
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || (form.querySelector('[name=country]') && !country)) {
        show('Please add your name, a valid email address and your country.', false); return;
      }
      var lines = [];
      ['interest', 'company', 'country', 'phone'].forEach(function (k) { if (fd.get(k)) lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + fd.get(k)); });
      lines.push('Form: ' + form.getAttribute('data-fn-form'));
      var msg = (fd.get('message') || '').trim();
      var details = lines.join('\n') + (msg ? '\n\n' + msg : '');
      var sid = null; try { sid = localStorage.getItem('fn_sid'); } catch (x) {}
      var rec = { name: name, email: email, message: details, source_page: location.pathname, referrer: document.referrer || 'direct', utm_source: new URLSearchParams(location.search).get('utm_source') || null, session_id: sid };
      var label = btn ? btn.innerHTML : ''; if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      try {
        if (typeof sb === 'undefined') throw new Error('Supabase not loaded');
        var r = await sb.from('contact_submissions').insert(rec); if (r.error) throw r.error;
        if (typeof sendNotification === 'function') sendNotification('contact_submissions', rec);
        form.reset(); show("Thank you. We've received your message and will reply within one working day.", true);
        if (window.dataLayer) window.dataLayer.push({ event: 'lead_request', form: form.getAttribute('data-fn-form'), country: country || '' });
      } catch (err) {
        show('Sorry, the form could not be sent. Your email app will open so you can send it to info@finologynexus.com instead.', false);
        location.href = 'mailto:info@finologynexus.com?subject=' + encodeURIComponent('Enquiry from website') + '&body=' + encodeURIComponent('Name: ' + name + '\nEmail: ' + email + '\n' + details);
      } finally { if (btn) { btn.disabled = false; btn.innerHTML = label; } }
    });
  });
})();
