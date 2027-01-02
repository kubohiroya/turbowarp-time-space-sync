import {createFixedInputOwnerEditors, fixedNumberAt, fixedTextAt} from '@kubohiroya/turbowarp-extension-data-editor';
import type {FixedBlockSnapshot} from '@kubohiroya/turbowarp-extension-data-editor';
import schemas from '../schemas/block-editor-fixed-inputs.schema.json' with {type: 'json'};
import {extensionConfig} from './config.js';

/** What the blocks accept beyond the schema. A reporter beside the edited input refuses the save. */
function validate(opcode: string, argument: string, _candidate: unknown, snapshot: FixedBlockSnapshot): boolean {
  if (argument === 'REFRESH_US') return Math.round(fixedNumberAt(snapshot, 'REFRESH_US')) > 0;
  if (opcode === 'patternReferenceJson') {
    const sigma = fixedNumberAt(snapshot, 'SIGMA_METERS');
    const measuredBy = fixedTextAt(snapshot, 'MEASURED_BY').trim();
    return sigma >= 0 && ['tape', 'laser', 'nominal'].includes(measuredBy) && (measuredBy !== 'nominal' || sigma > 0);
  }
  return true;
}

/** What the editing form calls each input, and the rules its schema cannot state. */
const inputTexts: Readonly<Record<string, Record<'ja' | 'en', {readonly label: string; readonly help?: string}>>> = {
  SECONDS: {
    ja: {label: '校正の時間（秒）', help: '既定のパターンでは6.2秒以上にします。短いと校正に失敗します。'},
    en: {label: 'Calibration time (s)', help: 'The default pattern needs at least 6.2 seconds, or calibration fails.'}
  },
  'measurePatternCorners.SECONDS': {
    ja: {label: '測定の時間（秒）'},
    en: {label: 'Measuring time (s)'}
  },
  REFRESH_US: {
    ja: {label: '表示のリフレッシュ間隔（マイクロ秒）', help: '0より大きくします。60Hzの画面では16667です。'},
    en: {label: 'Display refresh interval (µs)', help: 'Must be greater than 0. A 60 Hz display uses 16667.'}
  },
  SIGMA_METERS: {
    ja: {label: '測定の標準偏差（m）', help: '測定方法が nominal のときは、0より大きくします。'},
    en: {label: 'Standard deviation of the measurement (m)', help: 'Must be greater than 0 when the method is nominal.'}
  },
  MEASURED_BY: {
    ja: {label: '測定方法', help: 'tape は巻尺、laser はレーザー距離計、nominal は測っていない公称値です。'},
    en: {label: 'How it was measured', help: 'tape and laser are measurements; nominal is a stated size.'}
  }
};

export const createFixedInputEditors = (japanese: boolean) => createFixedInputOwnerEditors({
  extensionId: extensionConfig.id, repository: 'turbowarp-time-space-sync', schemas,
  projectChoice: (_opcode, _argument, value) => value.trim(), validate,
  describe: (opcode, argument) => (inputTexts[`${opcode}.${argument}`] ?? inputTexts[argument])?.[japanese ? 'ja' : 'en']
}).options();
