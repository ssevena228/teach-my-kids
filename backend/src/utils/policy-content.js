const prefix = 'policy:v1:';
export const decodePolicy = (value) => {
  if (!value?.startsWith(prefix)) return value || '';
  try {
    const parsed = JSON.parse(value.slice(prefix.length));
    return parsed && typeof parsed === 'object' && !policyError(parsed) ? parsed : value;
  } catch { return value; }
};
export const encodePolicy = (value) => typeof value === 'string' ? value : prefix + JSON.stringify(value);
export const policyError = (value) => {
  if (value == null) return false;
  if (typeof value === 'string') return value.length > 20000;
  if (!value || Array.isArray(value) || !['text', 'html'].includes(value.mode)) return true;
  if (['text', 'html', 'css'].some((key) => typeof value[key] !== 'string' || value[key].length > 20000)) return true;
  if (value.js !== undefined && (typeof value.js !== 'string' || value.js.length > 20000)) return true;
  return Buffer.byteLength(encodePolicy(value), 'utf8') > 60000;
};
