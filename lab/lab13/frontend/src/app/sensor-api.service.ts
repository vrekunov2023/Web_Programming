import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../environments/environment';
import { SearchResult, Sensor, SensorData, Summary } from './sensor';
@Injectable({ providedIn: 'root' })
export class SensorApi {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;
  search(values: Record<string, string | number>) {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== '') params = params.set(key, value);
    }
    return this.http.get<SearchResult>(this.url + '/search', { params });
  }
  summary() { return this.http.get<Summary>(this.url + '/statistics/summary'); }
  create(data: SensorData) { return this.http.post<Sensor>(this.url, data); }
  update(id: string, data: Partial<SensorData>) {
    return this.http.patch<Sensor>(this.url + '/' + encodeURIComponent(id), data);
  }
  remove(id: string) { return this.http.delete<void>(this.url + '/' + encodeURIComponent(id)); }
}
