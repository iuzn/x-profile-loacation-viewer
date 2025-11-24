import {
  BaseStorage,
  createStorage,
  StorageType,
} from '@/shared/storages/base';

export type LocationProcessingMode = 'hover' | 'visible';

const DEFAULT_MODE: LocationProcessingMode = 'hover';
const STORAGE_KEY = 'location_processing_mode';

const storage = createStorage<LocationProcessingMode>(STORAGE_KEY, DEFAULT_MODE, {
  storageType: StorageType.Local,
  liveUpdate: true,
});

const locationModeStorage: BaseStorage<LocationProcessingMode> = {
  ...storage,
};

export default locationModeStorage;
