import AsyncStorage from '@react-native-async-storage/async-storage';
import { Persistence } from 'firebase/auth';

/**
 * Firebase JS SDK v11'de getReactNativePersistence, @firebase/auth paketinin
 * react-native export'unda (`dist/rn/index.js`) mevcuttur.
 * TypeScript tipi bunu görmez ama Metro RN bundle'ı doğru yükler.
 */
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getReactNativePersistence } = require('@firebase/auth') as {
  getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
};

const AsyncStoragePersistence: Persistence = getReactNativePersistence(AsyncStorage);

export default AsyncStoragePersistence;
