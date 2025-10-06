import type { ServiceAddons } from '@feathersjs/feathers';
import { HealthService } from './health.class';

export { HealthService };
export type HealthServiceType = HealthService & ServiceAddons<any>;
