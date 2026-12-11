import {
  AlgorithmId,
  DiskRequest,
  ScheduleResult,
  ScheduleStep,
  SeekDirection,
  SimulationConfig,
} from '../types/disk';

export const ALL_ALGORITHMS: AlgorithmId[] = [
  'FCFS',
  'SSTF',
  'SCAN',
  'C-SCAN',
  'LOOK',
  'C-LOOK',
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function makeInitialStep(initialHead: number, direction: SeekDirection): ScheduleStep {
  return {
    stepIndex: 0,
    fromCylinder: initialHead,
    toCylinder: initialHead,
    distance: 0,
    cumulativeMovement: 0,
    servedRequestId: null,
    isBoundaryMove: false,
    isWrapJump: false,
    direction,
    hardware: null,
  };
}

interface InternalMove {
  toCylinder: number;
  servedRequest: DiskRequest | null;
  isBoundaryMove: boolean;
  isWrapJump: boolean;
  direction: SeekDirection;
}

function buildResult(
  algorithm: AlgorithmId,
  initialHead: number,
  initialDirection: SeekDirection,
  moves: InternalMove[]
): ScheduleResult {
  const steps: ScheduleStep[] = [makeInitialStep(initialHead, initialDirection)];
  let current = initialHead;
  let cumulative = 0;
  let maxSingleSeek = 0;
  let boundaryOverhead = 0;
  const serviceOrder: number[] = [];

  moves.forEach((m, idx) => {
    const distance = Math.abs(m.toCylinder - current);
    cumulative += distance;
    if (distance > maxSingleSeek) maxSingleSeek = distance;
    if (m.isBoundaryMove || m.isWrapJump) {
      boundaryOverhead += distance;
    }
    if (m.servedRequest) {
      serviceOrder.push(m.toCylinder);
    }

    steps.push({
      stepIndex: idx + 1,
      fromCylinder: current,
      toCylinder: m.toCylinder,
      distance,
      cumulativeMovement: cumulative,
      servedRequestId: m.servedRequest ? m.servedRequest.id : null,
      isBoundaryMove: m.isBoundaryMove,
      isWrapJump: m.isWrapJump,
      direction: m.direction,
      hardware: m.servedRequest ? m.servedRequest.hardware : null,
    });

    current = m.toCylinder;
  });

  const requestCount = serviceOrder.length;
  return {
    algorithm,
    steps,
    serviceOrder,
    totalHeadMovement: cumulative,
    averageSeekDistance: requestCount > 0 ? Number((cumulative / requestCount).toFixed(2)) : 0,
    maxSingleSeek,
    boundaryOverhead,
    requestCount,
  };
}

function runFCFS(
  requests: DiskRequest[],
  head: number,
  direction: SeekDirection
): InternalMove[] {
  let current = head;
  let dir = direction;
  return requests.map((req) => {
    if (req.cylinder > current) dir = 'up';
    else if (req.cylinder < current) dir = 'down';
    current = req.cylinder;
    return {
      toCylinder: req.cylinder,
      servedRequest: req,
      isBoundaryMove: false,
      isWrapJump: false,
      direction: dir,
    };
  });
}

function runSSTF(
  requests: DiskRequest[],
  head: number,
  direction: SeekDirection
): InternalMove[] {
  const remaining = [...requests];
  const moves: InternalMove[] = [];
  let current = head;
  let dir = direction;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Math.abs(remaining[0].cylinder - current);

    for (let i = 1; i < remaining.length; i++) {
      const dist = Math.abs(remaining[i].cylinder - current);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      } else if (dist === bestDist) {
        // Tie-breaker: prefer current sweep direction
        const candidateIsUp = remaining[i].cylinder >= current;
        if ((dir === 'up' && candidateIsUp) || (dir === 'down' && !candidateIsUp)) {
          bestIdx = i;
        }
      }
    }

    const chosen = remaining.splice(bestIdx, 1)[0];
    if (chosen.cylinder > current) dir = 'up';
    else if (chosen.cylinder < current) dir = 'down';
    current = chosen.cylinder;

    moves.push({
      toCylinder: chosen.cylinder,
      servedRequest: chosen,
      isBoundaryMove: false,
      isWrapJump: false,
      direction: dir,
    });
  }

  return moves;
}

function runElevator(
  algorithm: 'SCAN' | 'C-SCAN' | 'LOOK' | 'C-LOOK',
  requests: DiskRequest[],
  head: number,
  minCyl: number,
  maxCyl: number,
  initialDir: SeekDirection
): InternalMove[] {
  if (requests.length === 0) return [];

  const moves: InternalMove[] = [];
  const sorted = [...requests].sort((a, b) => a.cylinder - b.cylinder);

  // Split requests into those >= head and < head (or <= head and > head when going down)
  const higher = sorted.filter((r) => r.cylinder > head);
  const equal = sorted.filter((r) => r.cylinder === head);
  const lower = sorted.filter((r) => r.cylinder < head).reverse(); // descending for downward sweep

  const isCircular = algorithm === 'C-SCAN' || algorithm === 'C-LOOK';
  const hitsBoundary = algorithm === 'SCAN' || algorithm === 'C-SCAN';

  const pushService = (req: DiskRequest, dir: SeekDirection) => {
    moves.push({
      toCylinder: req.cylinder,
      servedRequest: req,
      isBoundaryMove: false,
      isWrapJump: false,
      direction: dir,
    });
  };

  if (initialDir === 'up') {
    // Serve equal first, then ascending higher
    equal.forEach((r) => pushService(r, 'up'));
    higher.forEach((r) => pushService(r, 'up'));

    const remainingLower = [...lower]; // descending
    if (remainingLower.length > 0) {
      const lastUpCyl =
        higher.length > 0 ? higher[higher.length - 1].cylinder : head;

      if (hitsBoundary && lastUpCyl < maxCyl) {
        moves.push({
          toCylinder: maxCyl,
          servedRequest: null,
          isBoundaryMove: true,
          isWrapJump: false,
          direction: 'up',
        });
      }

      if (isCircular) {
        const ascendingLower = [...remainingLower].reverse(); // min -> max
        if (hitsBoundary) {
          moves.push({
            toCylinder: minCyl,
            servedRequest: null,
            isBoundaryMove: true,
            isWrapJump: true,
            direction: 'down',
          });
        } else {
          // C-LOOK jumps directly to lowest pending request
          const first = ascendingLower.shift()!;
          moves.push({
            toCylinder: first.cylinder,
            servedRequest: first,
            isBoundaryMove: false,
            isWrapJump: true,
            direction: 'down',
          });
        }
        ascendingLower.forEach((r) => pushService(r, 'up'));
      } else {
        // SCAN / LOOK reverses down
        remainingLower.forEach((r) => pushService(r, 'down'));
      }
    }
  } else {
    // initialDir === 'down'
    equal.forEach((r) => pushService(r, 'down'));
    lower.forEach((r) => pushService(r, 'down'));

    const remainingHigher = [...higher]; // ascending
    if (remainingHigher.length > 0) {
      const lastDownCyl =
        lower.length > 0 ? lower[lower.length - 1].cylinder : head;

      if (hitsBoundary && lastDownCyl > minCyl) {
        moves.push({
          toCylinder: minCyl,
          servedRequest: null,
          isBoundaryMove: true,
          isWrapJump: false,
          direction: 'down',
        });
      }

      if (isCircular) {
        const descendingHigher = [...remainingHigher].reverse(); // max -> min
        if (hitsBoundary) {
          moves.push({
            toCylinder: maxCyl,
            servedRequest: null,
            isBoundaryMove: true,
            isWrapJump: true,
            direction: 'up',
          });
        } else {
          // C-LOOK jumps directly to highest pending request
          const first = descendingHigher.shift()!;
          moves.push({
            toCylinder: first.cylinder,
            servedRequest: first,
            isBoundaryMove: false,
            isWrapJump: true,
            direction: 'up',
          });
        }
        descendingHigher.forEach((r) => pushService(r, 'down'));
      } else {
        // SCAN / LOOK reverses up
        remainingHigher.forEach((r) => pushService(r, 'up'));
      }
    }
  }

  return moves;
}

export function runScheduleAlgorithm(
  algorithm: AlgorithmId,
  config: Pick<
    SimulationConfig,
    'requests' | 'initialHead' | 'minCylinder' | 'maxCylinder' | 'initialDirection'
  >
): ScheduleResult {
  const minCyl = Math.min(config.minCylinder, config.maxCylinder);
  const maxCyl = Math.max(config.minCylinder, config.maxCylinder);
  const head = clamp(config.initialHead, minCyl, maxCyl);
  const clampedRequests = config.requests.map((r) => ({
    ...r,
    cylinder: clamp(r.cylinder, minCyl, maxCyl),
  }));

  let moves: InternalMove[] = [];

  switch (algorithm) {
    case 'FCFS':
      moves = runFCFS(clampedRequests, head, config.initialDirection);
      break;
    case 'SSTF':
      moves = runSSTF(clampedRequests, head, config.initialDirection);
      break;
    case 'SCAN':
    case 'C-SCAN':
    case 'LOOK':
    case 'C-LOOK':
      moves = runElevator(
        algorithm,
        clampedRequests,
        head,
        minCyl,
        maxCyl,
        config.initialDirection
      );
      break;
  }

  return buildResult(algorithm, head, config.initialDirection, moves);
}

export function compareAllAlgorithms(
  config: Pick<
    SimulationConfig,
    'requests' | 'initialHead' | 'minCylinder' | 'maxCylinder' | 'initialDirection'
  >
): ScheduleResult[] {
  return ALL_ALGORITHMS.map((algo) => runScheduleAlgorithm(algo, config));
}
