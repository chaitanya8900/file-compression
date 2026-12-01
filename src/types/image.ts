export type SupportedMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export type OutputFormatOption = 'original' | SupportedMimeType;

export type CompressionMode = 'auto' | 'target-size' | 'custom-quality';

export type SizeUnit = 'KB' | 'MB';

export interface CompressionSettings {
  mode: CompressionMode;
  targetSizeValue: number;
  targetSizeUnit: SizeUnit;
  customQuality: number; // 1 - 100
  outputFormat: OutputFormatOption;
  allowResize: boolean;
}

export type ImageItemStatus = 'idle' | 'queued' | 'compressing' | 'done' | 'error';

export interface CompressionResult {
  blob: Blob;
  previewUrl: string;
  size: number;
  width: number;
  height: number;
  mimeType: SupportedMimeType;
  qualityUsed: number; // 1 - 100
  iterations: number;
  resized: boolean;
  targetReached?: boolean;
  targetBytes?: number;
  notice?: string;
}

export interface ImageItem {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  originalMimeType: SupportedMimeType;
  originalPreviewUrl: string;
  status: ImageItemStatus;
  progress: number; // 0 - 100
  error?: string;
  result?: CompressionResult;
}

export interface ValidationFailure {
  fileName: string;
  reason: string;
}
