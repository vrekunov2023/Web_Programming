import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, Observable, Subscription, timeout } from 'rxjs';
import { Sensor, SensorData, SensorStatus, Summary } from './sensor';
import { SensorApi } from './sensor-api.service';
@Component({
  selector: 'app-root', standalone: true, imports: [FormsModule, DecimalPipe],
  templateUrl: './app.html', styleUrl: './app.css'
})
export class App implements OnInit {
  private readonly api = inject(SensorApi);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;
  readonly sensors = signal<Sensor[]>([]);
  readonly summary = signal<Summary | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly total = signal(0);
  readonly totalPages = signal(0);
  page = 1; readonly limit = 10;
  search = ''; location = ''; status = ''; sort = 'createdAt'; order = 'desc';
  private applied = { search: '', location: '', status: '', sort: 'createdAt', order: 'desc' };
  editingId: string | null = null;
  form: SensorData = this.emptyForm();
  ngOnInit(): void { this.reload(); }
  private emptyForm(): SensorData {
    return { name: '', location: 'Львів', district: '', status: 'active',
      batteryLevel: 100, noiseLevel: 0, isOnline: true };
  }
  reload(): void {
    this.request?.unsubscribe();
    this.loading.set(true); this.error.set('');
    this.request = forkJoin({
      list: this.api.search({ ...this.applied, page: this.page, limit: this.limit }),
      summary: this.api.summary()
    }).pipe(timeout(60000), takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ list, summary }) => {
        if (this.page > 1 && this.page > list.pagination.totalPages) {
          this.page = Math.max(1, list.pagination.totalPages); this.reload(); return;
        }
        this.sensors.set(list.data); this.total.set(list.pagination.total);
        this.totalPages.set(list.pagination.totalPages); this.summary.set(summary);
        this.loading.set(false);
      },
      error: (e: unknown) => { this.error.set(this.message(e)); this.loading.set(false); }
    });
  }
  find(): void {
    if (this.saving()) return;
    this.applied = { search: this.search.trim(), location: this.location.trim(),
      status: this.status, sort: this.sort, order: this.order };
    this.page = 1; this.reload();
  }
  resetFilters(): void {
    this.search = ''; this.location = ''; this.status = '';
    this.sort = 'createdAt'; this.order = 'desc'; this.find();
  }
  changePage(step: number): void {
    const next = this.page + step;
    if (this.saving() || this.loading() || next < 1 || next > this.totalPages()) return;
    this.page = next; this.reload();
  }
  edit(sensor: Sensor): void {
    if (this.saving()) return;
    this.editingId = sensor._id;
    this.form = { name: sensor.name, location: sensor.location, district: sensor.district || '',
      status: sensor.status, batteryLevel: sensor.batteryLevel,
      noiseLevel: sensor.noiseLevel, isOnline: sensor.isOnline };
    this.error.set('');
    document.getElementById('add-heading')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  cancelEdit(): void { this.editingId = null; this.form = this.emptyForm(); }
  save(): void {
    if (this.saving()) return;
    const data = { ...this.form, name: this.form.name.trim(),
      location: this.form.location.trim(), district: this.form.district.trim() };
    if (!data.name || !data.location || data.name.length > 100 || data.location.length > 100 ||
      data.district.length > 100 || typeof data.batteryLevel !== 'number' ||
      !Number.isFinite(data.batteryLevel) || data.batteryLevel < 0 || data.batteryLevel > 100 ||
      typeof data.noiseLevel !== 'number' || !Number.isFinite(data.noiseLevel) ||
      data.noiseLevel < 0 || data.noiseLevel > 140 ||
      !(['active','inactive','maintenance'] as string[]).includes(data.status)) {
      this.error.set('Перевірте назву, місто, заряд 0–100% та рівень шуму 0–140 дБ.'); return;
    }
    const editing = this.editingId;
    this.mutate(editing ? this.api.update(editing, data) : this.api.create(data),
      editing ? 'Зміни датчика збережено.' : 'Датчик додано.', () => this.cancelEdit());
  }
  toggleStatus(sensor: Sensor): void {
    const status: SensorStatus = sensor.status === 'active' ? 'inactive' : 'active';
    this.mutate(this.api.update(sensor._id, { status }), 'Статус датчика змінено.', () => {
      if (this.editingId === sensor._id) this.form.status = status;
    });
  }
  deleteSensor(sensor: Sensor): void {
    if (this.saving() || !window.confirm(`Видалити датчик «${sensor.name}»?`)) return;
    this.mutate(this.api.remove(sensor._id), 'Датчик видалено.', () => {
      if (this.editingId === sensor._id) this.cancelEdit();
    });
  }
  private mutate<T>(action: Observable<T>, success: string, after: () => void): void {
    if (this.saving()) return;
    this.request?.unsubscribe(); this.loading.set(false);
    this.saving.set(true); this.error.set(''); this.feedback.set('');
    action.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { after(); this.saving.set(false); this.feedback.set(success); this.reload(); },
      error: (e: unknown) => { this.saving.set(false); this.error.set(this.message(e)); }
    });
  }
  private message(e: unknown): string {
    if (e instanceof HttpErrorResponse) {
      if (e.status === 0) return 'Не вдалося зв’язатися із сервером. Перевірте backend і натисніть «Оновити». Якщо зберігали запис, перед повтором перевірте список.';
      if (e.status === 404) return 'Датчик уже відсутній. Оновіть список.';
      if (e.error && typeof e.error.error === 'string') return e.error.error;
      return 'Помилка сервера: ' + e.status;
    }
    return 'Не вдалося завантажити дані. Перевірте сервер і натисніть «Оновити».';
  }
}
