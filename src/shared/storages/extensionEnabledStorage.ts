import {
  BaseStorage,
  createStorage,
  StorageType,
} from '@/shared/storages/base';

const TOGGLE_KEY = 'extension_enabled';
const DEFAULT_ENABLED = true;

const storage = createStorage<boolean>(TOGGLE_KEY, DEFAULT_ENABLED, {
  storageType: StorageType.Local,
  liveUpdate: true,
});

/**
 * Extension enabled/disabled state storage
 */
const extensionEnabledStorage: BaseStorage<boolean> = {
  ...storage,
};

export default extensionEnabledStorage;

