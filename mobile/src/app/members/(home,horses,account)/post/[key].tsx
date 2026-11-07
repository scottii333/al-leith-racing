import { useLocalSearchParams } from 'expo-router';

import { PostScreen } from '@/features/post/post-screen';

/** One post on its own page, opened as /members/post/<key> from the feed or a profile. */
export default function MembersPostRoute() {
  const { key } = useLocalSearchParams<{ key: string }>();
  return <PostScreen postKey={key} />;
}
