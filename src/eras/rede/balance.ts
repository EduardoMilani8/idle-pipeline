// Every number of the local network era (era 5) in one place, so the pacing
// simulator (`npm run sim`) can tune them. See docs/ARQUITETURA.md.

export const REDE_BALANCE = {
  /** The coaxial cable: the computers share one wire and the network runs by itself (like the oscillator). */
  cable: { baseCost: 10 },

  /** Computers in the office: base + level. Each sends this many requests per second. */
  computers: { base: 2, requestsPerSecond: 1, maxLevel: 30, baseCost: 20, costGrowth: 1.45 },

  /** What an answered request is worth, in packets, before the services and the internet. */
  valueBase: 4,

  /**
   * Nothing that fills the server or the shared cable past this can be
   * bought: above 100% the queue would grow forever and the office stop.
   */
  overload: 0.98,

  /** Seconds a user waits on average before giving up (the satisfaction's yardstick). */
  patienceSeconds: 2,

  /** The file server (endless): requests per second of the first service it answers, × factor per level. */
  server: { baseCapacity: 4, factor: 1.6, maxLevel: 60, baseCost: 300, costGrowth: 2.3 },

  /**
   * How the computers are wired (coaxial bus, hub, switch, router): how much
   * of the cable's capacity the requests really get. On a shared cable
   * (bus, hub) they collide; a switch gives each computer its own port, both
   * ways at once. The router joins the office to other networks.
   */
  topology: { efficiency: [0.35, 0.45, 2, 2], baseCost: 600, costGrowth: 250 },

  /** Cabling (10 Mb/s, 100 Mb/s, 1 Gb/s, 10 Gb/s): requests per second one cable carries. */
  cabling: { capacity: [20, 200, 2_000, 20_000], baseCost: 300_000, costGrowth: 100 },

  /**
   * Services (endless): files, printer, e-mail, intranet, web… Each is worth
   * more, but asks more of the server (heavier requests).
   */
  services: { valueGrowth: 1.8, heavinessGrowth: 1.3, maxLevel: 60, baseCost: 80, costGrowth: 2.13 },

  /**
   * The internet (dial-up modem, ISDN, ADSL, fiber), once there is a router:
   * requests from outside, worth more, that also fill the queue.
   */
  internet: { requiresTopology: 3, extraLoad: [0, 0.25, 0.5, 1, 2], value: [1, 2, 4, 8, 16], baseCost: 2e9, costGrowth: 20 },

  /** The era is over (v0.6: "Em breve: Datacenter") with fiber and the users this satisfied. */
  complete: { internetLevel: 4, minSatisfaction: 0.9 },
};

export type RedeBalance = typeof REDE_BALANCE;
