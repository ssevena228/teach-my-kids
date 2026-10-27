export const policyFields = (value) => typeof value === 'string'
  ? { mode: 'text', text: value, html: '', css: '', js: '' }
  : { mode: 'text', text: '', html: '', css: '', ...value, js: value?.js ?? '' };

export function policyHtmlToText(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.body.querySelectorAll('script, style, template, noscript, [hidden], [aria-hidden="true"]').forEach((node) => node.remove());
  const blocks = new Set('ADDRESS ARTICLE ASIDE BLOCKQUOTE DIV DL DT DD FOOTER HEADER H1 H2 H3 H4 H5 H6 MAIN NAV P SECTION TABLE UL OL PRE'.split(' '));
  const read = (node) => {
    if (node.nodeType === 3) return node.textContent.replace(/\s+/g, ' ');
    if (node.nodeType !== 1) return '';
    if (node.tagName === 'BR') return '\n';
    if (node.tagName === 'HR') return '\n\n';
    const content = [...node.childNodes].map(read).join('');
    if (node.tagName === 'LI') {
      const list = node.parentElement;
      const items = [...list.children].filter((item) => item.tagName === 'LI');
      const number = (Number.parseInt(list.getAttribute('start'), 10) || 1) + items.indexOf(node);
      return `\n${list.tagName === 'OL' ? `${number}.` : '•'} ${content.trim()}\n`;
    }
    if (node.tagName === 'TR') return `${content}\n`;
    if (node.tagName === 'TD' || node.tagName === 'TH') return `${content.trim()}\t`;
    return blocks.has(node.tagName) ? `\n\n${content.trim()}\n\n` : content;
  };
  return [...doc.body.childNodes].map(read).join('')
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function policyDocument(html, css, brandName, nonce, js = '') {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const allowed = new Set('P DIV SPAN SECTION ARTICLE HEADER FOOTER H1 H2 H3 H4 H5 H6 UL OL LI DL DT DD STRONG B EM I U S BR HR BLOCKQUOTE PRE CODE TABLE THEAD TBODY TFOOT TR TH TD CAPTION A BUTTON'.split(' '));
  for (const node of [...doc.body.querySelectorAll('*')]) {
    if (!allowed.has(node.tagName)) { node.remove(); continue; }
    for (const attribute of [...node.attributes]) {
      const name = attribute.name;
      const safeLink = name === 'href' && node.tagName === 'A' && /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(attribute.value.trim());
      if (!['class', 'id', 'style', 'title', 'colspan', 'rowspan', 'type', 'aria-label', 'aria-expanded', 'aria-controls', 'hidden'].includes(name) && !safeLink) node.removeAttribute(name);
    }
  }
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) walker.currentNode.textContent = walker.currentNode.textContent.replace(/\bGrow\s+Wing\b|\{brandName\}/gi, () => brandName || 'Our team');
  // Escape tag delimiters before serializing CSS.
  const style = doc.createElement('style');
  style.textContent = `html{overflow:hidden}body{margin:0;padding:0;display:flow-root;font-family:'Geist','Geist Fallback',Arial,Helvetica,sans-serif;line-height:1.8;color:#475569;overflow-wrap:anywhere}code,pre,kbd,samp{font-family:'Geist Mono','Geist Mono Fallback',monospace}button{font-family:inherit}table{max-width:100%} ${css.replace(/</g, "\\3c ")}`;
  doc.head.replaceChildren();
  const meta = doc.createElement('meta');
  meta.httpEquiv = 'Content-Security-Policy';
  meta.content = `default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'nonce-${nonce}'; form-action 'none'; base-uri 'none'`;
  const fonts = doc.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Geist:wght@100..900&family=Geist+Mono:wght@100..900&display=swap';
  doc.head.append(meta, fonts, style);
  const viewport = doc.createElement('meta');
  viewport.name = 'viewport';
  viewport.content = 'width=device-width, initial-scale=1';
  doc.head.append(viewport);
  const script = doc.createElement('script');
  script.setAttribute('nonce', nonce);
  script.textContent = `(() => {
    let pending = false;
    const report = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        const body = document.body;
        const styles = getComputedStyle(body);
        const height = Math.ceil(Math.max(body.scrollHeight, body.getBoundingClientRect().height) + parseFloat(styles.marginTop || 0) + parseFloat(styles.marginBottom || 0));
        parent.postMessage({ type: 'policy-height', height }, '*');
      });
    };
    new ResizeObserver(report).observe(document.body);
    window.addEventListener('message', (event) => {
      if (event.source === parent && event.data === 'measure-policy') report();
    });
    window.addEventListener('load', report);
    window.addEventListener('resize', report);
    report();
  })();`;
  doc.body.append(script);
  if (js.trim()) {
    const customScript = doc.createElement('script');
    customScript.setAttribute('nonce', nonce);
    // A nonce-authorized data script avoids inserting user code into HTML markup.
    customScript.src = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(js);
    doc.body.append(customScript);
  }
  return '<!doctype html>'  + doc.documentElement.outerHTML;
}
