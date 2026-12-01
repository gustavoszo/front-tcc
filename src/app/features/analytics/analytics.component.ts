import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ChartConfiguration } from 'chart.js/auto';
import { ChartComponent } from '../../shared/components/chart/chart.component';
import { FinanceStoreService } from '../../core/services/finance-store.service';
import { InsightsService } from '../../core/services/insights.service';
import { InsightsResponse } from '../../core/models/insights.model';

const CATEGORY_COLORS = ['#1d1d1f', '#0071e3', '#34c759', '#ff9f0a', '#ff3b30', '#af52de', '#5ac8fa'];

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CurrencyPipe, MatCardModule, MatIconModule, MatProgressBarModule, ChartComponent],
  templateUrl: './analytics.component.html',
  styleUrl: './analytics.component.scss',
})
export class AnalyticsComponent implements OnInit {
  readonly store = inject(FinanceStoreService);
  private readonly insightsService = inject(InsightsService);

  // Análise do módulo de IA (risco + despesas fora do padrão)
  readonly insights = signal<InsightsResponse | null>(null);
  readonly insightsLoading = signal(false);
  readonly insightsError = signal(false);

  readonly riskLabel: Record<string, string> = { BAIXO: 'Risco baixo', MEDIO: 'Risco médio', ALTO: 'Risco alto' };
  readonly riskColor: Record<string, string> = { BAIXO: '#34c759', MEDIO: '#ff9f0a', ALTO: '#ff3b30' };

  readonly overBudgetItems = computed(() =>
    this.store.budgets().filter((b) => b.currentSpent > b.limitValue)
  );

  readonly overviewChartData = computed<ChartConfiguration['data']>(() => ({
    labels: ['Receitas', 'Despesas'],
    datasets: [
      {
        label: 'Total (R$)',
        data: [this.store.totalIncome(), this.store.totalExpense()],
        backgroundColor: ['#34c759', '#1d1d1f'],
        borderRadius: 8,
        maxBarThickness: 64,
      },
    ],
  }));

  readonly overviewChartOptions: ChartConfiguration['options'] = {
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

  readonly expensesChartData = computed<ChartConfiguration['data']>(() => {
    const entries = this.store.expensesByCategory();
    return {
      labels: entries.map((e) => e.name),
      datasets: [
        {
          data: entries.map((e) => e.total),
          backgroundColor: entries.map((_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]),
          borderColor: '#ffffff',
          borderWidth: 2,
        },
      ],
    };
  });

  readonly expensesChartOptions: ChartConfiguration['options'] = {
    plugins: { legend: { position: 'bottom' } },
  };

  loadInsights(): void {
    this.insightsLoading.set(true);
    this.insightsError.set(false);
    this.insightsService.getInsights(this.store.currentMonth, this.store.currentYear).subscribe({
      next: (r) => {
        this.insights.set(r);
        this.insightsLoading.set(false);
      },
      error: () => {
        this.insightsError.set(true);
        this.insightsLoading.set(false);
      },
    });
  }

  ngOnInit(): void {
    this.loadInsights();
    if (this.store.categories().length === 0 && this.store.transactions().length === 0) {
      this.store.loadAll();
    }
  }

  budgetProgress(currentSpent: number, limitValue: number): number {
    if (limitValue <= 0) return 0;
    return Math.min(100, Math.round((currentSpent / limitValue) * 100));
  }
}
