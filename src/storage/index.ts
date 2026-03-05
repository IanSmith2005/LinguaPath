import { localStorageAdapter } from './LocalStorageAdapter'
import type { IStorageAdapter } from './IStorageAdapter'

// Single swap point: change this one export to switch storage backends.
// Future: export const storageAdapter = new ApiStorageAdapter(config)
export const storageAdapter: IStorageAdapter = localStorageAdapter
