import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { SensorApiService } from '../services/sensor-api.service';
import { Sensor, SensorInput, SensorQuery, SensorStatus, Summary }
  from '../models/sensor';

type Draft = Required<SensorInput> & { name: string };
const emptyDraft = (): Draft => ({
  name: '', location: '', district: '', status: 'active',
  batteryLevel: 50, noiseLevel: 45, isOnline: true
});
@Component({
  selector: 'app-sensors',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sensors.component.html',
  styleUrls: ['./sensors.component.css']
})
export class SensorsComponent implements OnInit {
  private api = inject(SensorApiService);
  sensors = signal<Sensor[]>([]);
  total = signal(0);
  stats = signal<Summary | null>(null);
  loading = signal(false);
  statsLoading = signal(false);
  saving = signal(false);
  error = signal('');
  statsError = signal('');
  actionError = signal('');
  editId = signal<string | null>(null);
  draft = emptyDraft();
  searchText = '';
  status: SensorStatus | '' = '';
  sort: NonNullable<SensorQuery['sort']> = 'createdAt';

  ngOnInit() { this.load(); this.loadStats(); }
load() {
  if (this.loading()) return;
  this.loading.set(true);
  this.error.set('');
  this.api.search({
    search: this.searchText, status: this.status,
    sort: this.sort, order: 'desc', page: 1, limit: 100
  }).pipe(finalize(() => this.loading.set(false)))
    .subscribe({
      next: res => {
        this.sensors.set(res.data);
        this.total.set(res.pagination.total);
      },
      error: err => this.error.set(this.message(err))
    });
}
loadStats() {
  if (this.statsLoading()) return;
  this.statsLoading.set(true);
  this.statsError.set('');
  this.stats.set(null);
  this.api.summary().pipe(
    finalize(() => this.statsLoading.set(false))
  ).subscribe({
    next: value => this.stats.set(value),
    error: err => this.statsError.set(this.message(err))
  });
}
resetFilters() {
  this.searchText = '';
  this.status = '';
  this.sort = 'createdAt';
  this.load();
}
private message(err: HttpErrorResponse): string {
  if (err.status === 0) return 'Немає відповіді API. Перевірте мережу і CORS.';
  if (err.status === 400) return 'Перевірте дані: ' +
    (err.error?.error ?? 'Некоректний запит');
  if (err.status === 404) return 'Запис або маршрут не знайдено.';
  if (err.status >= 500) return 'Сервер недоступний. Повторіть пізніше.';
  return `Помилка запиту (${err.status}).`;
}
  busy() { return this.loading() || this.statsLoading() || this.saving(); }
  edit(sensor: Sensor) {
    this.actionError.set('');
    this.editId.set(sensor._id);
    this.draft = {
      name: sensor.name, location: sensor.location,
      district: sensor.district ?? '', status: sensor.status,
      batteryLevel: sensor.batteryLevel, noiseLevel: sensor.noiseLevel,
      isOnline: sensor.isOnline
    };
  }
  cancel() {
    this.editId.set(null);
    this.draft = emptyDraft();
    this.actionError.set('');
  }
  save() {
    if (this.busy()) return;
    const body = { ...this.draft, name: this.draft.name.trim(),
      location: this.draft.location.trim(), district: this.draft.district.trim() };
    const valid = body.name && body.location &&
      [body.name, body.location, body.district].every(s => s.length <= 100) &&
      Number.isFinite(body.batteryLevel) && body.batteryLevel >= 0 &&
      body.batteryLevel <= 100 && Number.isFinite(body.noiseLevel) &&
      body.noiseLevel >= 0 && body.noiseLevel <= 140;
    if (!valid) { this.actionError.set('Перевірте поля форми.'); return; }
    this.actionError.set('');
    this.saving.set(true);
    const id = this.editId();
    const request = id ? this.api.update(id, body) : this.api.create(body);
    request.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => { this.cancel(); this.resetFilters(); this.loadStats(); },
      error: err => this.actionError.set(this.message(err))
    });
  }
  remove(sensor: Sensor) {
    if (this.busy() || !confirm(`Видалити ${sensor.name}?`)) return;
    this.actionError.set(''); this.saving.set(true);
    this.api.remove(sensor._id).pipe(
      finalize(() => this.saving.set(false))
    ).subscribe({
      next: () => { this.cancel(); this.load(); this.loadStats(); },
      error: err => this.actionError.set(this.message(err))
    });
  }
}
