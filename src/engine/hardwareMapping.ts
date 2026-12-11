import { AccessOperation, DiskRequest, HardwareCoordinate, StoredDiskBlock } from '../types/disk';

export const MODEL_PLATTERS = 3;
export const MODEL_SURFACES = 6; // 2 per platter
export const MODEL_SECTORS_PER_TRACK = 16;

const DEFAULT_SAMPLE_RECORDS: { keyName: string; payload: string }[] = [
  { keyName: 'boot_hdr.bin', payload: 'MBR Partition Table & Bootloader Stage 1' },
  { keyName: 'inode_tbl.dat', payload: 'Root directory inode map (blocks 0x04..0x1F)' },
  { keyName: 'user_cfg.json', payload: '{"theme":"dark","rpm":7200,"cache":"write-back"}' },
  { keyName: 'swap_p12.mem', payload: 'Suspended process page frame 0x7FF2A0' },
  { keyName: 'kernel_sym.map', payload: 'sys_read=0xffffffff81204a10 sys_write=0x81204b90' },
  { keyName: 'fs_journal.log', payload: 'TXN#4082 COMMIT inode=124 bytes=4096' },
  { keyName: 'index_cache.db', payload: 'B-Tree leaf node keys [user_01 .. user_48]' },
  { keyName: 'telemetry.csv', payload: '2026-12-11,seek_ms=4.5,temp_c=38,ok' },
];

/**
 * Deterministically maps a cylinder request and index to realistic
 * Cylinder-Head-Sector (CHS) coordinates within our 3-platter (6-surface) model.
 */
export function buildHardwareCoordinate(
  cylinder: number,
  seedIndex: number
): HardwareCoordinate {
  const surface = Math.abs((cylinder * 3 + seedIndex * 5) % MODEL_SURFACES);
  const platter = Math.floor(surface / 2);
  const sector = Math.abs((cylinder * 7 + seedIndex * 11) % MODEL_SECTORS_PER_TRACK);
  return {
    cylinder,
    platter,
    surface,
    head: surface,
    sector,
  };
}

export function createStoredBlock(
  keyName: string,
  payload: string,
  cylinder: number,
  seedIndex: number
): StoredDiskBlock {
  const cleanName = keyName.trim() || `block_${cylinder}.dat`;
  const cleanPayload = payload.trim() || `Data stored at cylinder ${cylinder}`;
  return {
    id: `blk-${cylinder}-${seedIndex}-${Math.random().toString(36).slice(2, 6)}`,
    keyName: cleanName,
    payload: cleanPayload,
    cylinder,
    hardware: buildHardwareCoordinate(cylinder, seedIndex),
    sizeBytes: Math.max(512, new TextEncoder().encode(cleanPayload).length * 32),
    writtenAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  };
}

export function createDefaultStoredBlocks(cylinders: number[]): StoredDiskBlock[] {
  return cylinders.map((cyl, idx) => {
    const sample = DEFAULT_SAMPLE_RECORDS[idx % DEFAULT_SAMPLE_RECORDS.length];
    return createStoredBlock(sample.keyName, sample.payload, cyl, idx);
  });
}

export function createDiskRequest(
  cylinder: number,
  index: number,
  operation?: AccessOperation,
  block?: Pick<StoredDiskBlock, 'id' | 'keyName' | 'payload' | 'hardware'>
): DiskRequest {
  const op: AccessOperation = operation ?? (index % 3 === 1 ? 'WRITE' : 'READ');
  return {
    id: `req-${cylinder}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    cylinder,
    operation: op,
    label: block?.keyName ?? `IO#${index + 1}`,
    keyName: block?.keyName,
    payload: block?.payload,
    blockId: block?.id,
    hardware: block?.hardware ?? buildHardwareCoordinate(cylinder, index),
  };
}

export function createRequestsFromBlocks(
  blocks: StoredDiskBlock[],
  operation: AccessOperation = 'READ'
): DiskRequest[] {
  return blocks.map((blk, idx) =>
    createDiskRequest(blk.cylinder, idx, operation, blk)
  );
}

export function createRequestsFromCylinders(cylinders: number[]): DiskRequest[] {
  return cylinders.map((cyl, idx) => {
    const sample = DEFAULT_SAMPLE_RECORDS[idx % DEFAULT_SAMPLE_RECORDS.length];
    return createDiskRequest(cyl, idx, undefined, {
      id: `sample-${cyl}-${idx}`,
      keyName: sample.keyName,
      payload: sample.payload,
      hardware: buildHardwareCoordinate(cyl, idx),
    });
  });
}

/**
 * Maps a cylinder within [minCylinder, maxCylinder] to normalized radial position [0..1],
 * where 0 = outer track (cylinder 0) and 1 = inner track (maxCylinder).
 */
export function cylinderToNormalizedRadius(
  cylinder: number,
  minCylinder: number,
  maxCylinder: number
): number {
  const span = Math.max(1, maxCylinder - minCylinder);
  return Math.min(1, Math.max(0, (cylinder - minCylinder) / span));
}

/**
 * Maps a normalized radial position [0..1] to physical 3D platter radius (outer=2.45, inner=0.92).
 */
export function cylinderToPlatterRadius(
  cylinder: number,
  minCylinder: number,
  maxCylinder: number
): number {
  const t = cylinderToNormalizedRadius(cylinder, minCylinder, maxCylinder);
  const outerRadius = 2.45;
  const innerRadius = 0.92;
  return outerRadius - t * (outerRadius - innerRadius);
}

/**
 * Estimates realistic educational seek time (ms) from cylinder delta.
 * Uses a simplified nonlinear mechanical model: settle + k * sqrt(delta).
 */
export function estimateSeekTimeMs(distance: number): number {
  if (distance <= 0) return 0;
  return Number((1.2 + 0.48 * Math.sqrt(distance) + 0.04 * distance).toFixed(2));
}
