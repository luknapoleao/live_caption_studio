/** Barrel da camada de servicos. */
export { SettingsService } from "./SettingsService";
export { AudioCaptureService } from "./AudioCaptureService";
export { TranscriptionService } from "./TranscriptionService";
export { VmixService, type VmixTarget } from "./VmixService";
export { CaptionPipeline, type PipelineEvents } from "./CaptionPipeline";
export { WhisperApiProvider } from "./transcription/WhisperApiProvider";
export { FasterWhisperLocalProvider } from "./transcription/FasterWhisperLocalProvider";
