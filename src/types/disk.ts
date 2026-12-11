export type NavSection =
  | 'dashboard'
  | 'hardware'
  | 'algorithms'
  | 'performance';

export type DetailLevel = 'simple' | 'advanced';

export type AlgorithmId =
  | 'FCFS'
  | 'SSTF'
  | 'SCAN'
  | 'C-SCAN'
  | 'LOOK'
  | 'C-LOOK';

export type SeekDirection = 'up' | 'down';

export type AccessOperation = 'READ' | 'WRITE';

export type SimulationStatus =
  | 'ready'
  | 'running'
  | 'paused'
  | 'slow_motion'
  | 'completed';

export type SlowMotionPhase =
  | 'idle'
  | 'seeking'
  | 'surface_select'
  | 'track_lock'
  | 'sector_approach'
  | 'data_transfer';

export interface HardwareCoordinate {
  cylinder: number;
  platter: number; // 0..2 (3 platters)
  surface: number; // 0..5 (2 surfaces per platter)
  head: number; // 0..5 (1 head per surface)
  sector: number; // 0..15 (16 logical sectors per track in model)
}

export interface DiskRequest {
  id: string;
  cylinder: number;
  operation: AccessOperation;
  label: string;
  keyName?: string;
  payload?: string;
  blockId?: string;
  hardware: HardwareCoordinate;
}

export interface StoredDiskBlock {
  id: string;
  keyName: string;
  payload: string;
  cylinder: number;
  hardware: HardwareCoordinate;
  sizeBytes: number;
  writtenAt: string;
}

export interface ExtractedRecordEvent {
  stepIndex: number;
  operation: AccessOperation;
  keyName: string;
  payload: string;
  cylinder: number;
  hardware: HardwareCoordinate;
  seekDistance: number;
  cumulativeMovement: number;
}

export interface SimulationConfig {
  algorithm: AlgorithmId;
  requests: DiskRequest[];
  initialHead: number;
  minCylinder: number;
  maxCylinder: number;
  initialDirection: SeekDirection;
  speed: number; // 0.25 to 3.0
  slowMotionEnabled: boolean;
}

export interface ScheduleStep {
  stepIndex: number; // 0 = initial state, 1..N = movements
  fromCylinder: number;
  toCylinder: number;
  distance: number;
  cumulativeMovement: number;
  servedRequestId: string | null; // null if boundary sweep (SCAN / C-SCAN end)
  isBoundaryMove: boolean;
  isWrapJump: boolean; // C-SCAN / C-LOOK logical wrap jump
  direction: SeekDirection;
  hardware: HardwareCoordinate | null;
}

export interface ScheduleResult {
  algorithm: AlgorithmId;
  steps: ScheduleStep[];
  serviceOrder: number[];
  totalHeadMovement: number;
  averageSeekDistance: number;
  maxSingleSeek: number;
  boundaryOverhead: number;
  requestCount: number;
}

export interface ExecutionLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'move' | 'service' | 'slowmo' | 'done';
  message: string;
  detail?: string;
}

export type HddComponentId =
  | 'platters'
  | 'spindle'
  | 'actuator'
  | 'heads'
  | 'tracks'
  | 'sectors'
  | 'cylinder'
  | 'chassis';

export interface HddComponentSpec {
  id: HddComponentId;
  name: string;
  shortRole: string;
  functionSummary: string;
  description: string;
  relationships: string[];
  metrics: { label: string; value: string }[];
}

export interface AlgorithmMetadata {
  id: AlgorithmId;
  name: string;
  fullName: string;
  summary: string;
  howItWorks: string;
  pros: string[];
  cons: string[];
  keyInsight: string;
  starvationRisk: 'None' | 'Possible';
}
