import { useTranslation } from '@/i18n';
import {
  WIN_COUNTRIES,
  WIN_LEVELS,
  WIN_SURFACES,
  type WinProblem,
} from '@/lib/data/horse-win-input';

import type { WinForm } from './win-form-values';

export type WinFieldsProps = {
  form: WinForm;
  set: <K extends keyof WinForm>(key: K, value: WinForm[K]) => void;
  problems: readonly WinProblem[];
};

/** The words of the three menus (country, level, surface) and of "(optional)". */
export function useWinChoices() {
  const { t } = useTranslation();
  return {
    optional: t('addHorse.optional'),
    countries: WIN_COUNTRIES.map((id) => ({ id, label: t(`horses.countries.${id}`) })),
    levels: WIN_LEVELS.map((id) => ({ id, label: t(`horseWins.levels.${id}`) })),
    surfaces: WIN_SURFACES.map((id) => ({ id, label: t(`horseWins.surfaces.${id}`) })),
  };
}
