(() => {
  const nav = document.querySelector('[data-nav]');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const btn = document.querySelector('[data-menu]'), sheet = document.querySelector('[data-sheet]');
  btn.addEventListener('click', () => { const open = sheet.hidden; sheet.hidden = !open; btn.setAttribute('aria-expanded', String(open)); nav.classList.add('scrolled'); });
  sheet.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { sheet.hidden = true; btn.setAttribute('aria-expanded', 'false'); }));

  document.querySelector('[data-year]').textContent = new Date().getFullYear();

  const form = document.querySelector('[data-quote]'), status = form.querySelector('[data-status]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    status.className = 'status';
    if (!data.name.trim()) { status.textContent = 'Please add your name'; status.classList.add('err'); return; }
    if (!data.phone.trim() && !data.email.trim()) { status.textContent = 'Add a phone number or email so we can reply'; status.classList.add('err'); return; }
    const b = form.querySelector('button[type=submit]'); b.disabled = true; status.textContent = 'Sending';
    try {
      const r = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Something went wrong');
      form.reset(); status.textContent = 'Thank you. We will be in touch soon'; status.classList.add('ok');
    } catch (err) { status.textContent = err.message + '. Please call or email us instead'; status.classList.add('err'); }
    finally { b.disabled = false; }
  });
})();
