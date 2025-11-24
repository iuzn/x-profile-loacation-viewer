import {
  BaseStorage,
  createStorage,
  StorageType,
} from '@/shared/storages/base';

// Stores the timestamp (ms) until when requests are paused
const storage = createStorage<number>('rate_limit_resume_at', 0, {
  storageType: StorageType.Local,
  liveUpdate: true,
});

const rateLimitStorage: BaseStorage<number> = {
  ...storage,
};

export default rateLimitStorage;
