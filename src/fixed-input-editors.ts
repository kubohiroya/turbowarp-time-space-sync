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

export const fixedInputEditors = createFixedInputOwnerEditors({
  extensionId: extensionConfig.id, repository: 'turbowarp-time-space-sync', schemas,
  projectChoice: (_opcode, _argument, value) => value.trim(), validate
}).options();
