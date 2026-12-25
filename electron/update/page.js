const el = id => document.getElementById(id), mb = n => (n / 1048576).toFixed(1);
window.updating.on(m => { if (m.what) el('what').textContent = m.what; if (m.all) { const p = Math.round((m.got / m.all) * 100); el('bar').setAttribute('aria-valuenow', p); el('bar').firstChild.style.width = p + '%'; el('how').textContent = m.got < m.all ? `${mb(m.got)} of ${mb(m.all)} MB` : 'Checking and starting'; } });
el('skip').onclick = () => { el('skip').disabled = true; window.updating.skip(); };
