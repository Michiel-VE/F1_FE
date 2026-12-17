import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';

interface RaceSummary {
  endDay?: string;
  startDay?: string;
  status?: string;
  raceEndDate?: string;
  race_end_date?: string;
  endDate?: string;
}

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './search.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Search implements OnInit {
  searchedYear = model<string>(new Date().getFullYear().toString());
  seasonCount = input<number>(10);

  topSeasonYear = signal<number>(new Date().getFullYear());
  years = computed<number[]>(() => {
    const top = this.topSeasonYear();
    const count = Math.max(1, this.seasonCount());
    return Array.from({ length: count }, (_, i) => top - i);
  });

  searchForm!: FormGroup;
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);

  ngOnInit() {
    const now = new Date();
    const fallbackYear = now.getFullYear();

    this.searchForm = this.fb.group({
      seasonYear: new FormControl(this.searchedYear(), { nonNullable: true }),
    });

    const url = `${environment.baseUrl}/races/${fallbackYear}`;

    this.http
      .get<RaceSummary[] | { races?: RaceSummary[]; data?: RaceSummary[] }>(url)
      .pipe(
        catchError(() => {
          this.topSeasonYear.set(fallbackYear);
          return of(null);
        }),
      )
      .subscribe((payload) => {
        const list = Array.isArray(payload)
          ? payload
          : payload?.races ?? payload?.data ?? [];
        const latestEnd = this.extractLatestRaceEndDate(list);

        if (latestEnd && now.getTime() >= latestEnd.getTime()) {
          this.topSeasonYear.set(fallbackYear + 1);
        } else {
          this.topSeasonYear.set(fallbackYear);
        }
      });
  }

  private extractLatestRaceEndDate(races: RaceSummary[]): Date | null {
    let latest: Date | null = null;
    for (const race of races) {
      if (race.status?.toUpperCase() === 'CANCELLED') {
        continue;
      }
      const raw = race.endDay ?? race.raceEndDate ?? race.race_end_date ?? race.endDate;
      if (!raw) {
        continue;
      }
      const parsed = this.parseDateValue(raw);
      if (!parsed) {
        continue;
      }
      if (!latest || parsed.getTime() > latest.getTime()) {
        latest = parsed;
      }
    }
    return latest;
  }

  private parseDateValue(raw: string): Date | null {
    const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
    if (dateOnlyMatch) {
      const year = Number(dateOnlyMatch[1]);
      const month = Number(dateOnlyMatch[2]) - 1;
      const day = Number(dateOnlyMatch[3]);
      const parsed = new Date(year, month, day, 23, 59, 59, 999);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    }

    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  onSubmit() {
    const selectedValue = this.searchForm.get('seasonYear')?.value;
    if (selectedValue && selectedValue !== this.searchedYear()) {
      this.searchedYear.set(selectedValue);
    }
  }
}