import { useId, useState } from 'react';
import PolicyContent from '../PolicyContent.jsx';
import { policyFields, policyHtmlToText } from '../../policy-content.js';
import { useSiteSettings } from '../../../site-settings/hooks/useSiteSettings.js';

export default function PolicyEditor({ label, value, onChange }) {
  const policy = policyFields(value);
  const editorId = useId();
  const [preview, setPreview] = useState(false);
  const { brandName } = useSiteSettings();
  const update = (field, next) => onChange({ ...policy, [field]: next });
  const changeMode = (mode) => {
    if (mode === policy.mode) return;
    onChange({ ...policy, mode, ...(mode === 'text' ? { text: policyHtmlToText(policy.html) } : {}) });
  };
  return <fieldset className="min-w-0 space-y-3 rounded-xl border border-slate-200 px-3 pb-3 pt-2">
    <legend className="px-1 text-sm font-semibold">{label}</legend>
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
      <div className="flex min-h-10 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-3 py-1">
        <label htmlFor={editorId} className="text-xs font-medium text-slate-600">{policy.mode === 'text' ? 'Policy text' : 'HTML'}</label>
        <div role="group" aria-label={`${label} content format`} className="inline-flex items-center gap-0.5">
          {['text', 'html'].map((mode) => <button key={mode} type="button" title={mode === 'text' ? 'Plain Text' : 'HTML + CSS + JS'} aria-label={mode === 'text' ? 'Plain Text' : 'HTML + CSS + JS'} aria-pressed={policy.mode === mode} onClick={() => changeMode(mode)} className={`inline-flex h-7 w-7 items-center justify-center rounded transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${policy.mode === mode ? 'bg-indigo-100 text-indigo-700' : 'text-slate-400 hover:bg-slate-200 hover:text-slate-700'}`}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {mode === 'text' ? <path d="M4 5h16M12 5v14M8 19h8" /> : <path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-13-4 16" />}
            </svg>
          </button>)}
        </div>
      </div>
      <textarea id={editorId} className={`block w-full resize-y border-0 bg-transparent p-3 text-sm leading-6 text-slate-800 outline-none ${policy.mode === 'html' ? 'font-mono' : ''}`} rows={policy.mode === 'text' ? 7 : 8} maxLength={20000} spellCheck={policy.mode === 'text'} placeholder={policy.mode === 'html' ? '<h2>Policy heading</h2><p>Your policy content...</p>' : 'Enter policy text…'} value={policy.mode === 'text' ? policy.text : policy.html} onChange={(event) => update(policy.mode === 'text' ? 'text' : 'html', event.target.value)} />
    </div>
    {policy.mode === 'html' && <>
        <label className="gw-label">CSS<textarea className="gw-input font-mono" rows={5} maxLength={20000} spellCheck={false} placeholder="h2 { color: #4338ca; }" value={policy.css} onChange={(event) => update('css', event.target.value)} /></label>
        <label className="gw-label">JavaScript (optional)<textarea className="gw-input font-mono" rows={5} maxLength={20000} spellCheck={false} placeholder="document.querySelector('h2')?.classList.add('highlight');" value={policy.js} onChange={(event) => update('js', event.target.value)} /></label>
        <p className="text-xs text-slate-500">CSS and JavaScript apply to this policy only. Add JavaScript without script tags. Text mode converts this HTML to readable text and keeps the original code.</p></>}
    <button type="button" className="text-xs font-semibold text-indigo-600" aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? 'Hide preview' : 'Show preview'}</button>
    {preview && <div className="rounded-lg border border-slate-200 p-3"><PolicyContent value={policy} title={`${label} preview`} brandName={brandName} /></div>}
  </fieldset>;
}
