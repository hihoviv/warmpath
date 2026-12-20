import type { Transport } from '../types';

/** A ride that is still part of the plan: requested or confirmed. Declined and cancelled rides are not. */
export const isActiveRide = (t: Transport) => t.status === 'requested' || t.status === 'confirmed';
export const isHomeRide = (t: Transport) => t.direction === 'home';

export const RIDE_STATUS: Record<Transport['status'], string> = { requested: 'Requested', confirmed: 'Confirmed', declined: 'Driver unavailable', cancelled: 'Cancelled' };

/** Short name for the ride: "Ride", "Backup ride", "Ride home", "Backup ride home". */
export const rideName = (t: Transport) => `${t.kind === 'backup' ? 'Backup ride' : 'Ride'}${isHomeRide(t) ? ' home' : ''}`;
