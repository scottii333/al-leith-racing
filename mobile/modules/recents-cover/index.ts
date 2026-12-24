import { requireOptionalNativeModule } from 'expo';

type RecentsCoverModule = { setHidden: (hidden: boolean) => Promise<void> };

/** Android only: null on an iPhone, which has its own cover, and in an app built before this module. */
export const RecentsCover = requireOptionalNativeModule<RecentsCoverModule>('RecentsCover');
