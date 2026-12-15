// The local network era's production formula: the queue.
//
//   requests per second (λ) = computers × requests each (+ the internet's)
//   server utilization (ρ)  = λ ÷ server capacity
//   response time           = service time ÷ (1 − ρ)   (+ the same on the cable)
//   satisfaction            = patience ÷ (patience + response time)
//   production              = requests served × value × satisfaction
//
// It is the M/M/1 queue: near 100% busy, the response time blows up (at 90%
// a request takes 10 times its service time). More computers bring more
// requests, until they push the server past the knee of that curve.
import type { EraStats } from '../../core/era';

export interface RedeStats extends EraStats {
  /** Computers in the office. */
  computers: number;
  /** Requests per second reaching the network (λ), the internet's included. */
  requests: number;
  /** Requests per second answered (at most what the server and the cable can take). */
  served: number;
  /** Requests per second the server answers at full speed (μ), and the time one takes. */
  serverCapacity: number;
  serviceSeconds: number;
  /** Share of the time the server is busy (ρ). */
  serverUtilization: number;
  /** Requests waiting in front of the server, on average (ρ ÷ (1 − ρ), Little's law). */
  queueLength: number;
  /** Wiring (0 bus, 1 hub, 2 switch, 3 router) and cabling (0 10 Mb/s … 3 10 Gb/s). */
  topology: number;
  cabling: number;
  /** Share of the time the cable is busy, and the time a request takes on it. */
  networkUtilization: number;
  networkSeconds: number;
  /** Seconds from a request to its answer, on average: cable + server, queues included. */
  responseSeconds: number;
  /** Share of the users who wait for the answer (patience ÷ (patience + response time)). */
  satisfaction: number;
  /** Services installed (0 = files only), the internet level, and what a request is worth. */
  services: number;
  internet: number;
  value: number;
  /** The computer from Era 4: × server capacity (its disk). */
  connectionBonus: number;
}
