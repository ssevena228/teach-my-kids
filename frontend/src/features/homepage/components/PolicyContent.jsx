import { useEffect, useMemo, useRef, useState } from 'react';
import { brandText } from '../../site-settings/brand.js';
import { policyDocument, policyFields } from '../policy-content.js';

function HtmlPolicy({ policy, brandName, title }) {
  const frame = useRef(null);
  const [height, setHeight] = useState(1);
  const [nonce] = useState(() => crypto.randomUUID().replaceAll('-', ''));
  const document = useMemo(() => policyDocument(policy.html, policy.css, brandName, nonce, policy.js), [policy.html, policy.css, policy.js, brandName, nonce]);
  useEffect(() => {
    const resize = (event) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== 'policy-height') return;
      const next = event.data.height;
      if (typeof next === 'number' && Number.isFinite(next) && next > 0) setHeight(Math.min(1000000, Math.ceil(next)));
    };
    window.addEventListener('message', resize);
    return () => window.removeEventListener('message', resize);
  }, []);
  return <iframe onLoad={() => frame.current?.contentWindow?.postMessage('measure-policy', '*')} ref={frame} title={title} sandbox="allow-scripts allow-top-navigation-to-custom-protocols" referrerPolicy="no-referrer" srcDoc={document} style={{ height }} className="block w-full border-0 bg-white" />;
}

export default function PolicyContent({ value, brandName, title }) {
  const policy = policyFields(value);
  if (policy.mode !== 'html') return <div className="whitespace-pre-wrap leading-8 text-slate-600">{brandText(policy.text, brandName)}</div>;
  return <HtmlPolicy policy={policy} brandName={brandName} title={title} />;
}
