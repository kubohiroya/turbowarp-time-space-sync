import type {SourceBinding, SourceEditorOptions} from '@kubohiroya/turbowarp-extension-data-editor/schema';
import {extensionConfig} from './config.js';
import {placementSchemaBundles, decodePlacementSource, validatePlacementSource, cameraModelSchemaBundle, decodeCameraModelSource, validateCameraModelSource} from './editor-schema.js';
export function createSourceEditorOptions(nowMs: () => number = Date.now): readonly SourceEditorOptions[] {
  const context = () => ({consumerId: extensionConfig.id, nowMs: nowMs(), settings: null});
  return [
    {apiVersion: 1, extensionId: extensionConfig.id, editorId: 'reference-source', opcodes: ["defineReference"].map(opcode => `${extensionConfig.id}_${opcode}`), bindings: [{argument: 'REFERENCE_JSON', variants: [{variantId: 'v1-json', format: 'json', schemaBundle: placementSchemaBundles.reference}], decode: source => {const decoded = decodePlacementSource(source, 'reference'); return {...decoded, data: decoded.data as ReturnType<SourceBinding['decode']>['data']};}, validateSource: (source, context) => validatePlacementSource(source, 'reference', context)}], validationContext: context},
    {apiVersion: 1, extensionId: extensionConfig.id, editorId: 'observation-source', opcodes: ["addPlacementObservation"].map(opcode => `${extensionConfig.id}_${opcode}`), bindings: [{argument: 'OBSERVATION_JSON', variants: [{variantId: 'v1-json', format: 'json', schemaBundle: placementSchemaBundles.observation}], decode: source => {const decoded = decodePlacementSource(source, 'observation'); return {...decoded, data: decoded.data as ReturnType<SourceBinding['decode']>['data']};}, validateSource: (source, context) => validatePlacementSource(source, 'observation', context)}], validationContext: context},
    {apiVersion: 1, extensionId: extensionConfig.id, editorId: 'camera-model-source', opcodes: ["setCameraModel"].map(opcode => `${extensionConfig.id}_${opcode}`), bindings: [{argument: 'MODEL_JSON', variants: [{variantId: 'json', format: 'json', schemaBundle: cameraModelSchemaBundle}], decode: decodeCameraModelSource, validateSource: (source, context) => validateCameraModelSource(source, context)}], validationContext: context}
  ];
}
