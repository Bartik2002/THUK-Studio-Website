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
