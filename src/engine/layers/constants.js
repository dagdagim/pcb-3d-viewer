export const LAYER_CONFIG = {
  SUBSTRATE: {
    name: 'FR4 Substrate',
    color: 0x8B4513,
    thickness: 1.6,
    z: 0
  },
  TOP_COPPER: {
    name: 'Top Copper',
    color: 0xFFD700,
    thickness: 0.035,
    z: 0.8
  },
  BOTTOM_COPPER: {
    name: 'Bottom Copper',
    color: 0xFFD700,
    thickness: 0.035,
    z: -0.8
  },
  TOP_SOLDER: {
    name: 'Top Solder Mask',
    color: 0x228B22,
    thickness: 0.02,
    z: 0.85,
    opacity: 0.7
  },
  BOTTOM_SOLDER: {
    name: 'Bottom Solder Mask',
    color: 0x228B22,
    thickness: 0.02,
    z: -0.85,
    opacity: 0.7
  }
};