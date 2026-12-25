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

  it('asks for no image before the first server', () => {
    expect(complaints({ withServer: 'false', serverImage: undefined })).toEqual(
      [],
    );
  });
});
