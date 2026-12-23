import { addressFromForwarded } from './client-address.js';

describe('addressFromForwarded', () => {
  it('reads the address the gateway wrote, whatever its form', () => {
    const read = addressFromForwarded;
    expect(read('for=203.0.113.7;host=api.example.com;proto=https')).toBe(
      '203.0.113.7',
    );
    expect(read('by=10.0.0.1;for="203.0.113.7:5123"')).toBe('203.0.113.7');
    expect(read('For="[2001:db8::7]:5123"')).toBe('2001:db8::7');
    expect(read('for=2001:db8::7')).toBe('2001:db8::7');
  });

  it('takes the last entry, so a caller cannot choose their own address', () => {
    expect(addressFromForwarded('for=1.1.1.1, for=203.0.113.7')).toBe(
      '203.0.113.7',
    );
    expect(addressFromForwarded('for="1.1.1.1, for=203.0.113.7')).toBe(
      '203.0.113.7',
    );
  });

  it('gives nothing for a missing or unusable header', () => {
    for (const header of [
      undefined,
      '',
      'proto=https',
      'for=unknown',
      'for=1.1.1.1, proto=https',
    ]) {
      expect(addressFromForwarded(header)).toBeUndefined();
    }
  });
});
