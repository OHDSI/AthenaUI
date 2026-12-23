const atom = "[a-z0-9!#$%&'*+/=?^_`{|}~-]+";
const quoted = /"(?:[a-z0-9!#$%&'*.(),<>\[\]:; @+/=?^_`{|}~-]|\\["\\])+"/i;
const word = '(?:' + atom + '|' + quoted.source + ')';
const localPart = new RegExp('^' + word + '(?:\\.' + word + ')*$', 'i');
const domainLabel = /^[a-z0-9!#$%&'*+/=?^_`{|}~]+(?:-+[a-z0-9!#$%&'*+/=?^_`{|}~]+)*$/i;

export function emailError(value: string): string | undefined {
  if (/[^\x00-\x7f]/.test(value)) return 'Use an email address with ASCII characters only.';
  if (!validEmail(value)) return 'Enter a valid email address.';
}

function validEmail(value: string) {
  const at = value.lastIndexOf('@');
  if (at < 1 || at > 64 || !localPart.test(value.slice(0, at))) return false;
  const domain = value.slice(at + 1);
  if (/^\[\d{1,3}(?:\.\d{1,3}){3}\]$/.test(domain)) return true;
  if (/^\[IPv6:[a-f0-9:.]+\]$/i.test(domain)) {
    try {
      return !!new URL('http://[' + domain.slice(6, -1) + ']').hostname;
    } catch (_) {
      return false;
    }
  }
  return domain.split('.').every(label => label.length <= 63 && domainLabel.test(label));
}
