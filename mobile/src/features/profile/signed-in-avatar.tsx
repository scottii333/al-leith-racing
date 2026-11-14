import { Text, View } from 'react-native';

import { size as sizes } from '@/constants/theme';
import { TrainerPhoto } from '@/features/team/trainer-photo';
import { initials } from '@/lib/initials';
import { getMember } from '@/lib/data/team';
import { useSession } from '@/lib/session';

import { useSignedInName } from './use-signed-in-name';

/**
 * The round photo of whoever is signed in: a trainer's portrait, or the initials on navy for an
 * owner or the admin (they have no photo in the app yet), never an empty circle.
 */
export function SignedInAvatar({ size }: { size: number }) {
  const session = useSession();
  const name = useSignedInName();
  const member = session?.role === 'trainer' ? getMember(session.trainerKey) : undefined;
  if (member) return <TrainerPhoto member={member} size={size} corner={size / 2} />;
  return (
    <View
      accessible={false}
      className="items-center justify-center rounded-full bg-primary"
      style={{ width: size, height: size }}
    >
      <Text
        className={`font-display text-on-primary ${size >= sizes.thumbLarge ? 'text-number' : 'text-section'}`}
      >
        {initials(name)}
      </Text>
    </View>
  );
}
