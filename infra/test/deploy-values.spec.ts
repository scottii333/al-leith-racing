import { API_VALUES, buildPlace } from './helpers.js';

// What the build complains about: each line names the value, and the stack that the cdk tool will not build.
function complaints(context: Record<string, unknown>): string[] {
  try {
    buildPlace('preview', context);
    return [];
  } catch (error) {
    return String(error).match(/\w+ is missing|alr-preview-\w+(?= aws-cdk)/g)!;
  }
}

describe('the values of the api stack', () => {
  it('builds when every value is given', () => {
    expect(complaints({})).toEqual([]);
  });

  it.each(Object.keys(API_VALUES))(
    'stops the api stack, and no other, when %s is forgotten or empty',
    (name) => {
      const stopped = [`${name} is missing`, 'alr-preview-api'];

      expect(complaints({ [name]: undefined })).toEqual(stopped);
      expect(complaints({ [name]: '' })).toEqual(stopped);
    },
  );

  it('names every forgotten value at once', () => {
    const nothing = Object.fromEntries(
      Object.keys(API_VALUES).map((name) => [name, undefined]),
    );

    expect(
      complaints(nothing)
        .filter((line) => line.endsWith('missing'))
        .sort(),
    ).toEqual(
      Object.keys(API_VALUES)
        .map((name) => `${name} is missing`)
        .sort(),
    );
  });

  it('asks for no image and no certificate before the first server, but for the parts that deploy makes', () => {
    const first = { withServer: 'false' };

    expect(
      complaints({
        ...first,
        serverImage: undefined,
        apiCertificateArn: undefined,
      }),
    ).toEqual([]);
    expect(complaints({ ...first, alarmEmail: undefined })).toContain(
      'alarmEmail is missing',
    );
    expect(
      complaints({ ...first, pushApnsApplicationArn: undefined }),
    ).toContain('pushApnsApplicationArn is missing');
  });

  it.each([
    ['apiCertificateArn', 'None'],
    // A certificate of another Region or account cannot be used by our gateway.
    ['apiCertificateArn', 'arn:aws:acm:us-east-1:123456789012:certificate/1a'],
    ['apiCertificateArn', 'arn:aws:acm:eu-north-1:999999999999:certificate/1a'],
    ['alarmEmail', 'None'],
    ['alarmEmail', 'a@example.com b@example.com'],
  ])('refuses %s=%s', (name, value) => {
    expect(() => buildPlace('preview', { [name]: value })).toThrow(
      `${name} must be`,
    );
  });
});
