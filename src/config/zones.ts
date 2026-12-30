/** The city changes colour as a run goes on. Hazards stay magenta and the runner cyan in every zone. */
export interface ZonePalette {
  readonly skyTop: number;
  readonly skyMiddle: number;
  readonly skyLow: number;
  readonly farCity: number;
  readonly cityLights: number;
  readonly ring: number;
  readonly edge: number;
  readonly grid: number;
  readonly floor: number;
}

export interface Zone {
  readonly name: string;
  readonly palette: ZonePalette;
}

/** Seconds survived in each zone. After the last zone the list starts again. */
export const ZONE_SECONDS = 20;
export const ZONE_FADE_SECONDS = 1.6;

export const ZONES: readonly Zone[] = [
  {
    name: 'NEON DISTRICT',
    palette: {
      skyTop: 0x05060f, skyMiddle: 0x0a1030, skyLow: 0x2a1660, farCity: 0x4a3aa8, cityLights: 0x4fc4f0,
      ring: 0x8b5cff, edge: 0x22e6ff, grid: 0x8b5cff, floor: 0x1a1250,
    },
  },
  {
    name: 'TOXIC SECTOR',
    palette: {
      skyTop: 0x030a0c, skyMiddle: 0x06231f, skyLow: 0x0f5a3c, farCity: 0x1f7a58, cityLights: 0x7dffa0,
      ring: 0x3dffa2, edge: 0x5dffb0, grid: 0x2fd08a, floor: 0x07382c,
    },
  },
  {
    name: 'SOLAR GRID',
    palette: {
      skyTop: 0x0c0508, skyMiddle: 0x2e1014, skyLow: 0x8a3416, farCity: 0x8f3f26, cityLights: 0xffa45c,
      ring: 0xff8a3d, edge: 0xffa04d, grid: 0xd9622b, floor: 0x43180f,
    },
  },
  {
    name: 'DEEP FREEZE',
    palette: {
      skyTop: 0x040a14, skyMiddle: 0x0a2547, skyLow: 0x1f6699, farCity: 0x2f78ad, cityLights: 0xc4f1ff,
      ring: 0x9fe4ff, edge: 0xbdf3ff, grid: 0x4aa8e0, floor: 0x0c3357,
    },
  },
  {
    name: 'GHOST CITY',
    palette: {
      skyTop: 0x07070b, skyMiddle: 0x191a24, skyLow: 0x474a60, farCity: 0x5c6078, cityLights: 0xe6e9ff,
      ring: 0xd5d9f5, edge: 0xffffff, grid: 0x8d92b3, floor: 0x24263a,
    },
  },
];
