import { ContentField, type ContentFieldProps } from './content-field';

type Side = Pick<ContentFieldProps, 'value' | 'onChangeText' | 'placeholder' | 'note' | 'error'>;

type BilingualFieldProps = Pick<ContentFieldProps, 'label' | 'limit' | 'multiline'> & {
  english: Side;
  arabic: Side;
};

/**
 * The English box, then the Arabic box, of one thing the app shows in both languages (a name, a
 * bio, a photo description). The admin types the Arabic too: nothing is translated for them.
 */
export function BilingualField({ english, arabic, ...shared }: BilingualFieldProps) {
  return (
    <>
      <ContentField {...shared} {...english} language="en" autoCapitalize="sentences" />
      <ContentField {...shared} {...arabic} language="ar" autoCapitalize="none" />
    </>
  );
}
