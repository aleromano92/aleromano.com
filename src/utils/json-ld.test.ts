import { describe, it, expect } from 'vitest';
import { serializeJsonLd } from './json-ld';

describe('serializeJsonLd', () => {
  const data = { '@type': 'BlogPosting', articleBody: 'Close it with </script><script>alert(1)</script> & <!-- more' };

  it('never writes a "<", so text cannot close the script element it is embedded in', () => {
    expect(serializeJsonLd(data)).not.toContain('<');
  });

  it('still parses back to the same data', () => {
    expect(JSON.parse(serializeJsonLd(data))).toEqual(data);
  });
});
