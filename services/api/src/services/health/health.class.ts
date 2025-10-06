import { Service, type ServiceMethods } from '@feathersjs/feathers';

interface HealthData {
  status: string;
}

export class HealthService implements ServiceMethods<HealthData> {
  async find(): Promise<HealthData> {
    return { status: 'ok' };
  }

  async get(id: string): Promise<HealthData> {
    throw new Error('Method not implemented');
  }

  async create(data: HealthData): Promise<HealthData> {
    throw new Error('Method not implemented');
  }

  async update(id: string, data: HealthData): Promise<HealthData> {
    throw new Error('Method not implemented');
  }

  async patch(id: string, data: HealthData): Promise<HealthData> {
    throw new Error('Method not implemented');
  }

  async remove(id: string): Promise<HealthData> {
    throw new Error('Method not implemented');
  }
}
