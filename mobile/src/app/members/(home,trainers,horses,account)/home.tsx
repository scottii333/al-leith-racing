import { MembersHome } from '@/features/members/members-home';
import { ScreenReady } from '@/lib/observe';

/** Members' Home tab. The screen lives in src/features/members. */
export default function MembersHomeRoute() {
  return (
    <>
      <MembersHome />
      <ScreenReady />
    </>
  );
}
