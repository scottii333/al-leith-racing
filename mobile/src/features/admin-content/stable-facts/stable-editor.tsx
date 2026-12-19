import { useState } from 'react';
import { View } from 'react-native';

import { DateField } from '@/components/ui/date-field';
import { ErrorText } from '@/components/ui/error-text';
import { SettingsGroup } from '@/features/settings/settings-rows';
import { useTranslation } from '@/i18n';
import {
  STABLE_FACTS_PATH,
  stableFactsRequest,
  type StableFacts,
} from '@/lib/api/admin-content-stable';
import { useContentWrite } from '@/lib/api/admin-content-write';

import { ContentForm } from '../shared/content-form';
import { useContentSave } from '../shared/use-content-save';
import { StableFigureRow } from './stable-figure-row';
import {
  dayFrom,
  digitsOf,
  type FigureKey,
  figuresFrom,
  formFrom,
  formProblems,
  GROUPS,
  isChanged,
  isoDayOf,
  LABEL_OF,
  maxOf,
  uaeToday,
} from './stable-form';

type StableEditorProps = {
  facts: StableFacts;
  /** Loads the numbers again after "someone changed this"; the editor then starts over from them. */
  reload: () => unknown;
};

/**
 * The eleven figures and the day they are true to, as the canvas draws them (Admin 58). Save is
 * off until something changed and every figure is a whole number our server takes; the server
 * checks again and refuses a save made on an old version.
 */
export function StableEditor({ facts, reload }: StableEditorProps) {
  const { t } = useTranslation();
  const write = useContentWrite();
  const [form, setForm] = useState(() => formFrom(facts));
  const problems = formProblems(form);
  const dirty = isChanged(form, facts);

  const saving = useContentSave({
    kind: 'stable',
    dirty,
    save: async () => {
      if (problems.length > 0) return undefined;
      return write(STABLE_FACTS_PATH, stableFactsRequest(figuresFrom(form), facts.version));
    },
  });

  const type = (key: FigureKey) => (typed: string) =>
    setForm((now) => ({ ...now, digits: { ...now.digits, [key]: digitsOf(typed, key) } }));
  const first = problems[0];
  const note = first
    ? first.problem === 'whole'
      ? t('adminContent.stable.problems.whole')
      : t('adminContent.stable.problems.tooBig', { max: String(maxOf(first.key)) })
    : undefined;

  return (
    <ContentForm
      title={t('adminContent.stable.title')}
      kind="stable"
      dirty={dirty}
      saveOff={problems.length > 0}
      form={saving}
      onReload={async () => {
        saving.clearProblem();
        await reload();
      }}
    >
      <ErrorText text={note} />
      {GROUPS.map((group) => (
        <SettingsGroup key={group.title} title={t(group.title)}>
          {group.keys.map((key) => (
            <StableFigureRow
              key={key}
              testID={`stable-${key}`}
              label={t(LABEL_OF[key])}
              digits={form.digits[key]}
              onChangeText={type(key)}
              invalid={problems.some((problem) => problem.key === key)}
            />
          ))}
        </SettingsGroup>
      ))}
      <SettingsGroup title={t('adminContent.stable.groups.asOf')}>
        <View className="px-md py-xs">
          <DateField
            label={t('adminContent.stable.date')}
            mode="date"
            value={dayFrom(form.asOf)}
            maximumDate={uaeToday()}
            placeholder={t('adminContent.stable.datePlaceholder')}
            onChange={(day) => setForm((now) => ({ ...now, asOf: isoDayOf(day) }))}
          />
        </View>
      </SettingsGroup>
    </ContentForm>
  );
}
