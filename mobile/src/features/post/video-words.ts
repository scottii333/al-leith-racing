import type { UpdateVideoWords } from '@/components/ui/update-video-controls';
import { useTranslation } from '@/i18n';

/** The update video's button words in the chosen language, naming the horse when there is one. */
export function useVideoWords(horse?: string): UpdateVideoWords {
  const { t } = useTranslation();
  return {
    play: t('members.video.play'),
    pause: t('members.video.pause'),
    mute: t('members.video.mute'),
    unmute: t('members.video.unmute'),
    fullScreen: t('members.video.fullScreen'),
    video: horse ? t('members.video.about', { horse }) : t('members.video.plain'),
    position: t('members.video.position'),
  };
}
