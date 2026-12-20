export type SensorStatus = 'active' | 'inactive' | 'maintenance';
export interface SensorData {
  name: string; location: string; district: string; status: SensorStatus;
  batteryLevel: number; noiseLevel: number; isOnline: boolean;
}
export interface Sensor extends SensorData { _id: string; id?: string; }
export interface SearchResult {
  data: Sensor[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
export interface Summary {
  total: number; active: number; inactive: number; lowBattery: number;
  avgBattery: number | null; avgNoise: number | null; maxNoise: number | null;
}
