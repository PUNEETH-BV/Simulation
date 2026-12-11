import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PRESET_WORKLOADS } from '../data/educationalContent';
import {
  createDefaultStoredBlocks,
  createDiskRequest,
  createRequestsFromBlocks,
  createStoredBlock,
  estimateSeekTimeMs,
} from '../engine/hardwareMapping';
import { compareAllAlgorithms, runScheduleAlgorithm } from '../engine/scheduler';
import {
  AccessOperation,
  AlgorithmId,
  DetailLevel,
  DiskRequest,
  ExecutionLogEntry,
  ExtractedRecordEvent,
  HardwareCoordinate,
  NavSection,
  ScheduleResult,
  ScheduleStep,
  SimulationConfig,
  SimulationStatus,
  SlowMotionPhase,
  StoredDiskBlock,
} from '../types/disk';

interface SimulationContextValue {
  activeSection: NavSection;
  setActiveSection: (section: NavSection) => void;
  detailLevel: DetailLevel;
  setDetailLevel: (level: DetailLevel) => void;
  config: SimulationConfig;
  updateConfig: (patch: Partial<SimulationConfig>) => void;
  scheduleResult: ScheduleResult;
  comparisonResults: ScheduleResult[];
  bestAlgorithmResult: ScheduleResult | null;
  stepIndex: number;
  currentStep: ScheduleStep;
  nextStepInfo: ScheduleStep | null;
  status: SimulationStatus;
  slowMotionPhase: SlowMotionPhase;
  completedRequestIds: Set<string>;
  pendingRequests: DiskRequest[];
  activeRequest: DiskRequest | null;
  activeHardware: HardwareCoordinate | null;
  diskStorage: StoredDiskBlock[];
  extractedRecords: ExtractedRecordEvent[];
  logs: ExecutionLogEntry[];
  play: () => void;
  pause: () => void;
  reset: () => void;
  nextStep: () => void;
  prevStep: () => void;
  jumpToStep: (idx: number) => void;
  addRequest: (cylinder: number, operation?: AccessOperation) => void;
  removeRequest: (id: string) => void;
  applyPreset: (presetId: string) => void;
  randomizeRequests: () => void;
  writeCustomDataToDisk: (
    keyName: string,
    payload: string,
    cylinder?: number,
    animateNow?: boolean
  ) => StoredDiskBlock;
  extractStoredBlocks: (blockIds?: string[], algorithm?: AlgorithmId) => void;
  deleteStoredBlock: (blockId: string) => void;
  clearDiskStorage: () => void;
}

const SimulationContext = createContext<SimulationContextValue | null>(null);

function formatSimTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function createInitialStorage(): StoredDiskBlock[] {
  return createDefaultStoredBlocks(PRESET_WORKLOADS[0].cylinders);
}

function createInitialConfig(initialBlocks: StoredDiskBlock[]): SimulationConfig {
  const preset = PRESET_WORKLOADS[0];
  return {
    algorithm: 'FCFS',
    requests: createRequestsFromBlocks(initialBlocks, 'READ'),
    initialHead: preset.initialHead,
    minCylinder: preset.minCylinder,
    maxCylinder: preset.maxCylinder,
    initialDirection: 'up',
    speed: 1,
    slowMotionEnabled: false,
  };
}

const SLOW_MOTION_SEQUENCE: { phase: SlowMotionPhase; durationMs: number }[] = [
  { phase: 'seeking', durationMs: 750 },
  { phase: 'surface_select', durationMs: 900 },
  { phase: 'track_lock', durationMs: 900 },
  { phase: 'sector_approach', durationMs: 1300 },
  { phase: 'data_transfer', durationMs: 950 },
];

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('simple');
  const [diskStorage, setDiskStorage] = useState<StoredDiskBlock[]>(
    createInitialStorage
  );
  const [config, setConfig] = useState<SimulationConfig>(() =>
    createInitialConfig(createInitialStorage())
  );
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [status, setStatus] = useState<SimulationStatus>('ready');
  const [slowMotionPhase, setSlowMotionPhase] = useState<SlowMotionPhase>('idle');
  const [logs, setLogs] = useState<ExecutionLogEntry[]>(() => [
    {
      id: 'init-0',
      timestamp: '00:00',
      level: 'info',
      message: 'Simulation initialized with FCFS algorithm',
      detail: 'Head parked at Cylinder 53 · 8 queued I/O requests',
    },
  ]);

  const simTickRef = useRef(0);
  const slowMoTimerRef = useRef<number | null>(null);

  const clearSlowMoTimer = useCallback(() => {
    if (slowMoTimerRef.current !== null) {
      window.clearTimeout(slowMoTimerRef.current);
      slowMoTimerRef.current = null;
    }
  }, []);

  const scheduleResult = useMemo(
    () => runScheduleAlgorithm(config.algorithm, config),
    [
      config.algorithm,
      config.requests,
      config.initialHead,
      config.minCylinder,
      config.maxCylinder,
      config.initialDirection,
    ]
  );

  const comparisonResults = useMemo(
    () => compareAllAlgorithms(config),
    [
      config.requests,
      config.initialHead,
      config.minCylinder,
      config.maxCylinder,
      config.initialDirection,
    ]
  );

  const bestAlgorithmResult = useMemo(() => {
    if (comparisonResults.length === 0) return null;
    return [...comparisonResults].sort(
      (a, b) => a.totalHeadMovement - b.totalHeadMovement
    )[0];
  }, [comparisonResults]);

  const safeStepIndex = Math.min(stepIndex, Math.max(0, scheduleResult.steps.length - 1));
  const currentStep = scheduleResult.steps[safeStepIndex] ?? scheduleResult.steps[0];
  const nextStepInfo =
    safeStepIndex + 1 < scheduleResult.steps.length
      ? scheduleResult.steps[safeStepIndex + 1]
      : null;

  const appendLog = useCallback(
    (
      level: ExecutionLogEntry['level'],
      message: string,
      detail?: string
    ) => {
      simTickRef.current += 1;
      const entry: ExecutionLogEntry = {
        id: `log-${Date.now()}-${simTickRef.current}`,
        timestamp: formatSimTime(simTickRef.current),
        level,
        message,
        detail,
      };
      setLogs((prev) => [...prev.slice(-80), entry]);
    },
    []
  );

  const completedRequestIds = useMemo(() => {
    const ids = new Set<string>();
    for (let i = 0; i <= safeStepIndex; i++) {
      const s = scheduleResult.steps[i];
      if (s?.servedRequestId) ids.add(s.servedRequestId);
    }
    return ids;
  }, [scheduleResult.steps, safeStepIndex]);

  const pendingRequests = useMemo(
    () => config.requests.filter((r) => !completedRequestIds.has(r.id)),
    [config.requests, completedRequestIds]
  );

  const activeRequest = useMemo(() => {
    if (!currentStep.servedRequestId) return null;
    return (
      config.requests.find((r) => r.id === currentStep.servedRequestId) ?? null
    );
  }, [currentStep.servedRequestId, config.requests]);

  const extractedRecords = useMemo<ExtractedRecordEvent[]>(() => {
    const out: ExtractedRecordEvent[] = [];
    for (let i = 1; i <= safeStepIndex; i++) {
      const s = scheduleResult.steps[i];
      if (!s?.servedRequestId || !s.hardware) continue;
      const req = config.requests.find((r) => r.id === s.servedRequestId);
      if (!req) continue;
      out.push({
        stepIndex: s.stepIndex,
        operation: req.operation,
        keyName: req.keyName ?? req.label,
        payload:
          req.payload ??
          `Block data at Cylinder ${s.toCylinder}, Sector ${s.hardware.sector}`,
        cylinder: s.toCylinder,
        hardware: s.hardware,
        seekDistance: s.distance,
        cumulativeMovement: s.cumulativeMovement,
      });
    }
    return out;
  }, [safeStepIndex, scheduleResult.steps, config.requests]);

  const activeHardware = useMemo<HardwareCoordinate | null>(() => {
    if (currentStep.hardware) return currentStep.hardware;
    return {
      cylinder: currentStep.toCylinder,
      platter: 0,
      surface: 0,
      head: 0,
      sector: 0,
    };
  }, [currentStep]);

  const resetSimulationState = useCallback(
    (nextConfig?: SimulationConfig, customNote?: string) => {
      clearSlowMoTimer();
      const targetCfg = nextConfig ?? config;
      setStepIndex(0);
      setStatus('ready');
      setSlowMotionPhase('idle');
      simTickRef.current = 0;
      setLogs([
        {
          id: `init-${Date.now()}`,
          timestamp: '00:00',
          level: 'info',
          message:
            customNote ??
            `Simulation initialized with ${targetCfg.algorithm} algorithm`,
          detail: `Head at Cylinder ${targetCfg.initialHead} · ${targetCfg.requests.length} queued requests`,
        },
      ]);
    },
    [clearSlowMoTimer, config]
  );

  const updateConfig = useCallback(
    (patch: Partial<SimulationConfig>) => {
      setConfig((prev) => {
        const next = { ...prev, ...patch };
        // Normalize cylinder bounds
        if (next.minCylinder > next.maxCylinder) {
          const tmp = next.minCylinder;
          next.minCylinder = next.maxCylinder;
          next.maxCylinder = tmp;
        }
        next.initialHead = Math.min(
          next.maxCylinder,
          Math.max(next.minCylinder, next.initialHead)
        );
        // Only reset simulation timeline if scheduling inputs changed (not speed/slowMotion toggle)
        const schedulingChanged =
          patch.algorithm !== undefined ||
          patch.requests !== undefined ||
          patch.initialHead !== undefined ||
          patch.minCylinder !== undefined ||
          patch.maxCylinder !== undefined ||
          patch.initialDirection !== undefined;

        if (schedulingChanged) {
          clearSlowMoTimer();
          setStepIndex(0);
          setStatus('ready');
          setSlowMotionPhase('idle');
          simTickRef.current = 0;
          setLogs([
            {
              id: `cfg-${Date.now()}`,
              timestamp: '00:00',
              level: 'info',
              message: `Configuration updated · ${next.algorithm}`,
              detail: `Head ${next.initialHead} · Range ${next.minCylinder}–${next.maxCylinder} · ${next.requests.length} requests`,
            },
          ]);
        }
        return next;
      });
    },
    [clearSlowMoTimer]
  );

  const logStepExecution = useCallback(
    (step: ScheduleStep) => {
      if (step.stepIndex === 0) return;
      const seekMs = estimateSeekTimeMs(step.distance);
      if (step.isWrapJump) {
        appendLog(
          'move',
          `Circular wrap from Cyl ${step.fromCylinder} -> Cyl ${step.toCylinder}`,
          `Jump distance: ${step.distance} tracks`
        );
      } else if (step.isBoundaryMove) {
        appendLog(
          'move',
          `Boundary sweep to Cyl ${step.toCylinder} (Distance: ${step.distance})`,
          `Est. seek ${seekMs} ms`
        );
      } else {
        appendLog(
          'move',
          `Moving head from ${step.fromCylinder} to ${step.toCylinder} (Distance: ${step.distance})`,
          `Est. seek ${seekMs} ms · Cumulative: ${step.cumulativeMovement}`
        );
      }

      if (step.servedRequestId && step.hardware) {
        const req = config.requests.find((r) => r.id === step.servedRequestId);
        appendLog(
          'service',
          `Request at Cyl ${step.toCylinder} serviced (${req?.operation ?? 'READ'})`,
          `Platter ${step.hardware.platter + 1} · Surface ${step.hardware.surface} · Head ${step.hardware.head} · Sector ${step.hardware.sector}`
        );
      }
    },
    [appendLog, config.requests]
  );

  // Advance one step; if slowMotionEnabled and request serviced, run micro-phase sequence
  const advanceToStep = useCallback(
    (targetIdx: number, continueAutoPlay: boolean) => {
      const steps = scheduleResult.steps;
      if (targetIdx >= steps.length) {
        setStatus('completed');
        setSlowMotionPhase('idle');
        appendLog(
          'done',
          `All ${scheduleResult.requestCount} requests completed (${config.algorithm})`,
          `Total head movement: ${scheduleResult.totalHeadMovement} cylinders`
        );
        return;
      }

      const step = steps[targetIdx];
      setStepIndex(targetIdx);

      if (config.slowMotionEnabled && step.servedRequestId && step.hardware) {
        clearSlowMoTimer();
        setStatus('slow_motion');
        const hw = step.hardware;
        const req = config.requests.find((r) => r.id === step.servedRequestId);

        const runPhase = (phaseIdx: number) => {
          if (phaseIdx >= SLOW_MOTION_SEQUENCE.length) {
            setSlowMotionPhase('idle');
            logStepExecution(step);
            if (targetIdx === steps.length - 1) {
              setStatus('completed');
              appendLog(
                'done',
                `All ${scheduleResult.requestCount} requests completed`,
                `Total movement: ${scheduleResult.totalHeadMovement} tracks`
              );
            } else if (continueAutoPlay) {
              setStatus('running');
            } else {
              setStatus('paused');
            }
            return;
          }

          const { phase, durationMs } = SLOW_MOTION_SEQUENCE[phaseIdx];
          setSlowMotionPhase(phase);

          if (phase === 'surface_select') {
            appendLog(
              'slowmo',
              `[Slow-Mo] Selecting Platter ${hw.platter + 1}, Surface ${hw.surface} (Head ${hw.head})`
            );
          } else if (phase === 'track_lock') {
            appendLog(
              'slowmo',
              `[Slow-Mo] Locking concentric Track ${hw.cylinder} (Cylinder ${hw.cylinder})`
            );
          } else if (phase === 'sector_approach') {
            appendLog(
              'slowmo',
              `[Slow-Mo] Rotating platter: Sector ${hw.sector} approaching Head ${hw.head}`
            );
          } else if (phase === 'data_transfer') {
            appendLog(
              'slowmo',
              `[Slow-Mo] ${req?.operation ?? 'READ'} block at CHS (${hw.cylinder}, ${hw.head}, ${hw.sector})`
            );
          }

          slowMoTimerRef.current = window.setTimeout(
            () => runPhase(phaseIdx + 1),
            Math.max(250, durationMs / config.speed)
          );
        };

        runPhase(0);
      } else {
        setSlowMotionPhase('idle');
        logStepExecution(step);
        if (targetIdx === steps.length - 1) {
          setStatus('completed');
          appendLog(
            'done',
            `All ${scheduleResult.requestCount} requests completed (${config.algorithm})`,
            `Total head movement: ${scheduleResult.totalHeadMovement} cylinders`
          );
        }
      }
    },
    [
      scheduleResult,
      config.slowMotionEnabled,
      config.speed,
      config.algorithm,
      config.requests,
      clearSlowMoTimer,
      appendLog,
      logStepExecution,
    ]
  );

  // Playback interval when status === 'running'
  useEffect(() => {
    if (status !== 'running') return;
    const delay = Math.max(220, Math.round(920 / config.speed));
    const timer = window.setTimeout(() => {
      advanceToStep(safeStepIndex + 1, true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [status, safeStepIndex, config.speed, advanceToStep]);

  useEffect(() => {
    return () => clearSlowMoTimer();
  }, [clearSlowMoTimer]);

  const play = useCallback(() => {
    if (scheduleResult.steps.length <= 1) return;
    if (safeStepIndex >= scheduleResult.steps.length - 1) {
      resetSimulationState(config, `Restarted ${config.algorithm} simulation`);
      setStatus('running');
      return;
    }
    setStatus('running');
  }, [
    scheduleResult.steps.length,
    safeStepIndex,
    resetSimulationState,
    config,
  ]);

  const pause = useCallback(() => {
    clearSlowMoTimer();
    setSlowMotionPhase('idle');
    if (status === 'running' || status === 'slow_motion') {
      setStatus('paused');
      appendLog('info', 'Simulation paused by user');
    }
  }, [clearSlowMoTimer, status, appendLog]);

  const reset = useCallback(() => {
    resetSimulationState();
  }, [resetSimulationState]);

  const nextStep = useCallback(() => {
    if (safeStepIndex >= scheduleResult.steps.length - 1) return;
    clearSlowMoTimer();
    setStatus('paused');
    advanceToStep(safeStepIndex + 1, false);
  }, [safeStepIndex, scheduleResult.steps.length, clearSlowMoTimer, advanceToStep]);

  const prevStep = useCallback(() => {
    if (safeStepIndex <= 0) return;
    clearSlowMoTimer();
    setSlowMotionPhase('idle');
    const prevIdx = safeStepIndex - 1;
    setStepIndex(prevIdx);
    setStatus(prevIdx === 0 ? 'ready' : 'paused');
    appendLog(
      'info',
      `Stepped back to step ${prevIdx} (Cyl ${scheduleResult.steps[prevIdx].toCylinder})`
    );
  }, [safeStepIndex, clearSlowMoTimer, appendLog, scheduleResult.steps]);

  const jumpToStep = useCallback(
    (idx: number) => {
      clearSlowMoTimer();
      setSlowMotionPhase('idle');
      const clamped = Math.max(0, Math.min(scheduleResult.steps.length - 1, idx));
      setStepIndex(clamped);
      if (clamped === 0) setStatus('ready');
      else if (clamped === scheduleResult.steps.length - 1) setStatus('completed');
      else setStatus('paused');
    },
    [clearSlowMoTimer, scheduleResult.steps.length]
  );

  const addRequest = useCallback(
    (cylinder: number, operation?: AccessOperation) => {
      const clamped = Math.min(
        config.maxCylinder,
        Math.max(config.minCylinder, Math.round(cylinder))
      );
      const newReq = createDiskRequest(clamped, config.requests.length, operation);
      updateConfig({ requests: [...config.requests, newReq] });
    },
    [config.maxCylinder, config.minCylinder, config.requests, updateConfig]
  );

  const removeRequest = useCallback(
    (id: string) => {
      updateConfig({
        requests: config.requests.filter((r) => r.id !== id),
      });
    },
    [config.requests, updateConfig]
  );

  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = PRESET_WORKLOADS.find((p) => p.id === presetId);
      if (!preset) return;
      const blocks = createDefaultStoredBlocks(preset.cylinders);
      setDiskStorage(blocks);
      updateConfig({
        initialHead: preset.initialHead,
        minCylinder: preset.minCylinder,
        maxCylinder: preset.maxCylinder,
        requests: createRequestsFromBlocks(blocks, 'READ'),
      });
    },
    [updateConfig]
  );

  const randomizeRequests = useCallback(() => {
    const span = config.maxCylinder - config.minCylinder;
    const count = 8;
    const cylinders: number[] = [];
    for (let i = 0; i < count; i++) {
      cylinders.push(
        config.minCylinder + Math.floor(Math.random() * (span + 1))
      );
    }
    const blocks = createDefaultStoredBlocks(cylinders);
    setDiskStorage(blocks);
    updateConfig({ requests: createRequestsFromBlocks(blocks, 'READ') });
  }, [config.minCylinder, config.maxCylinder, updateConfig]);

  const writeCustomDataToDisk = useCallback(
    (
      keyName: string,
      payload: string,
      cylinder?: number,
      animateNow = true
    ): StoredDiskBlock => {
      const span = Math.max(1, config.maxCylinder - config.minCylinder);
      const chosenCyl =
        cylinder !== undefined && Number.isFinite(cylinder)
          ? Math.min(config.maxCylinder, Math.max(config.minCylinder, Math.round(cylinder)))
          : config.minCylinder + Math.floor(Math.random() * (span + 1));

      const block = createStoredBlock(
        keyName,
        payload,
        chosenCyl,
        diskStorage.length
      );
      setDiskStorage((prev) => [...prev, block]);

      if (animateNow) {
        const writeReq = createDiskRequest(chosenCyl, 0, 'WRITE', block);
        clearSlowMoTimer();
        setConfig((prev) => ({
          ...prev,
          requests: [writeReq],
        }));
        setStepIndex(0);
        setSlowMotionPhase('idle');
        simTickRef.current = 0;
        setLogs([
          {
            id: `write-${Date.now()}`,
            timestamp: '00:00',
            level: 'info',
            message: `Writing "${block.keyName}" -> Cylinder ${block.cylinder}`,
            detail: `Payload: "${block.payload}" · P${block.hardware.platter + 1} S${block.hardware.surface} Sec${block.hardware.sector}`,
          },
        ]);
        setStatus('running');
      } else {
        appendLog(
          'service',
          `Stored "${block.keyName}" on Cyl ${block.cylinder} (P${block.hardware.platter + 1}·S${block.hardware.surface}·Sec${block.hardware.sector})`,
          `Data: "${block.payload}"`
        );
      }
      return block;
    },
    [
      config.maxCylinder,
      config.minCylinder,
      diskStorage.length,
      clearSlowMoTimer,
      appendLog,
    ]
  );

  const extractStoredBlocks = useCallback(
    (blockIds?: string[], algorithm?: AlgorithmId) => {
      const targetBlocks =
        blockIds && blockIds.length > 0
          ? diskStorage.filter((b) => blockIds.includes(b.id))
          : diskStorage;
      if (targetBlocks.length === 0) return;

      const reqs = createRequestsFromBlocks(targetBlocks, 'READ');
      clearSlowMoTimer();
      setConfig((prev) => ({
        ...prev,
        algorithm: algorithm ?? prev.algorithm,
        requests: reqs,
      }));
      setStepIndex(0);
      setSlowMotionPhase('idle');
      simTickRef.current = 0;
      setLogs([
        {
          id: `extract-${Date.now()}`,
          timestamp: '00:00',
          level: 'info',
          message: `Extracting ${reqs.length} stored block(s) using ${algorithm ?? config.algorithm}`,
          detail: `Cylinders: [${reqs.map((r) => r.cylinder).join(', ')}]`,
        },
      ]);
      setStatus('running');
    },
    [diskStorage, clearSlowMoTimer, config.algorithm]
  );

  const deleteStoredBlock = useCallback((blockId: string) => {
    setDiskStorage((prev) => prev.filter((b) => b.id !== blockId));
  }, []);

  const clearDiskStorage = useCallback(() => {
    setDiskStorage([]);
    updateConfig({ requests: [] });
  }, [updateConfig]);

  const value: SimulationContextValue = {
    activeSection,
    setActiveSection,
    detailLevel,
    setDetailLevel,
    config,
    updateConfig,
    scheduleResult,
    comparisonResults,
    bestAlgorithmResult,
    stepIndex: safeStepIndex,
    currentStep,
    nextStepInfo,
    status,
    slowMotionPhase,
    completedRequestIds,
    pendingRequests,
    activeRequest,
    activeHardware,
    diskStorage,
    extractedRecords,
    logs,
    play,
    pause,
    reset,
    nextStep,
    prevStep,
    jumpToStep,
    addRequest,
    removeRequest,
    applyPreset,
    randomizeRequests,
    writeCustomDataToDisk,
    extractStoredBlocks,
    deleteStoredBlock,
    clearDiskStorage,
  };

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  );
};

export function useSimulation(): SimulationContextValue {
  const ctx = useContext(SimulationContext);
  if (!ctx) {
    throw new Error('useSimulation must be used inside SimulationProvider');
  }
  return ctx;
}

export function formatAlgorithmLabel(id: AlgorithmId): string {
  return id;
}
