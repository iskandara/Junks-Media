// Copy-to-clipboard buttons for the email address (Connect section, footer Email pad).
// Markup: <button class="copy-btn" data-copy="address"> with .copy-labels holding .copy-send,
// .copy-address and .copy-done (CSS swaps them on hover, focus and after copying).
// One polite live region per page announces the result.
let live: HTMLElement | undefined;
const announce = (text: string) => {
  if (!live) {
    live = Object.assign(document.createElement('p'), { className: 'sr-only' });
    live.setAttribute('aria-live', 'polite');
    document.body.append(live);
  }
  live.textContent = text;
};

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers or no permission: copy through a hidden text field.
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.style.cssText = 'position:fixed;opacity:0';
    document.body.append(field);
    field.select();
    const ok = document.execCommand('copy');
    field.remove();
    return ok;
  }
}

for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-copy]')) {
  let timer: number | undefined;
  btn.addEventListener('click', async () => {
    const text = btn.dataset.copy!;
    if (!(await copyText(text))) { announce(`Could not copy. The address is ${text}`); return; }
    btn.removeAttribute('data-copied');
    void btn.offsetWidth; // restart the pop on every press
    btn.setAttribute('data-copied', '');
    announce('Email address copied');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { btn.removeAttribute('data-copied'); announce(''); }, 1800);
  });
}
