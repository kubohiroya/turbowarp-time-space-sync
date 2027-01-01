type TurboWarpExtension = import('@kubohiroya/turbowarp-runtime-adapter/extension').TurboWarpExtension;

/**
 * The VM runtime object extensions publish themselves on.
 *
 * Extensions find each other through named properties on it, so it is indexed
 * rather than closed: the properties that matter here belong to other packages
 * and are feature-detected before use.
 */
interface TurboWarpRuntime {
  on?(event: string, listener: (...args: unknown[]) => void): void;
  off?(event: string, listener: (...args: unknown[]) => void): void;
  [key: string]: unknown;
}

type ExtensionHost = import('@kubohiroya/turbowarp-runtime-adapter/extension').ExtensionHost;

interface ScratchApi extends ExtensionHost {
  vm?: {runtime?: TurboWarpRuntime};
}

declare const Scratch: ScratchApi;
