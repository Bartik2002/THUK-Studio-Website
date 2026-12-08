const links = Array.from(document.querySelectorAll('[data-slide]'));
function selectSlide(name) {
  for (const link of links) {
    const active = link.dataset.slide === name;
    link.setAttribute('aria-current', String(active));
    document.getElementById(link.dataset.slide).hidden = !active;
  }
}
selectSlide(links.some(link => link.hash === location.hash) ? location.hash.slice(1) : 'script');
for (const link of links) link.addEventListener('click', event => {
  event.preventDefault();
  selectSlide(link.dataset.slide);
});

const form = document.getElementById('invite-form');
if (location.search === '?requested=1') form.querySelector('.result').textContent = 'Request received. Thuk.studio will review your application.';
form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('button[type=submit]');
  if (submit.disabled) return;
  const result = form.querySelector('.result');
  submit.disabled = true;
  result.dataset.error = 'false';
  result.textContent = 'Sending your request…';
  try {
    const response = await fetch(form.action, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    if (!response.ok) throw new Error(response.status === 422 ? 'Check your name and email, then try again.' : 'Your request could not be saved. Please try again.');
    form.reset();
    result.textContent = 'Request received. Thuk.studio will review your application.';
  } catch (error) {
    result.dataset.error = 'true';
    result.textContent = error.message || 'Please try again.';
  } finally { submit.disabled = false; }
});

const timer = document.querySelector('.clock-units');
const deadline = Date.parse(document.getElementById('update-date').dateTime);
const units = Array.from(timer.querySelectorAll('[data-unit]'));
function updateCountdown() {
  const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  for (const [index, node] of units.entries()) {
    const value = String(values[index]).padStart(2, '0');
    if (node.textContent !== value) node.textContent = value;
  }
  timer.hidden = false;
  if (seconds === 0) {
    document.getElementById('update-copy').textContent = 'The 30-day countdown has ended. You can still request early access below. We’ll send invitations by email.';
    return;
  }
  window.setTimeout(updateCountdown, 1000);
}
updateCountdown();

const metrics = document.querySelector('.metrics');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if (metrics && 'IntersectionObserver' in window && !reducedMotion.matches) {
  const format = new Intl.NumberFormat('en-US');
  const counters = Array.from(metrics.querySelectorAll('[data-counter]'));
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const start = performance.now();
    function draw(now) {
      const elapsed = reducedMotion.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 1100));
      const progress = 1 - (1 - elapsed) ** 3;
      for (const counter of counters) {
        const value = Math.round(Number(counter.dataset.counter) * progress);
        counter.textContent = format.format(value) + '+';
      }
      if (elapsed < 1) requestAnimationFrame(draw);
    }
    draw(start);
  });
  observer.observe(metrics);
}
