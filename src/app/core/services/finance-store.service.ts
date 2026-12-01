import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Category, CategoryRequest } from '../models/category.model';
import { Transaction, TransactionRequest } from '../models/transaction.model';
import { Budget, BudgetRequest } from '../models/budget.model';
import { CategoryService } from './category.service';
import { TransactionService } from './transaction.service';
import { BudgetService } from './budget.service';

/**
 * Estado compartilhado das telas de Ledger e Analytics: evita buscar as
 * mesmas listas (categorias, transações, orçamentos) mais de uma vez e
 * mantém tudo reativo via signals.
 */
@Injectable({ providedIn: 'root' })
export class FinanceStoreService {
  private readonly categoryService = inject(CategoryService);
  private readonly transactionService = inject(TransactionService);
  private readonly budgetService = inject(BudgetService);

  readonly categories = signal<Category[]>([]);
  readonly transactions = signal<Transaction[]>([]);
  readonly budgets = signal<Budget[]>([]);
  readonly loading = signal(false);

  readonly currentMonth = new Date().getMonth() + 1;
  readonly currentYear = new Date().getFullYear();

  readonly categoryById = computed(() => {
    const map = new Map<number, Category>();
    for (const category of this.categories()) map.set(category.id, category);
    return map;
  });

  readonly totalIncome = computed(() =>
    this.transactions()
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + Number(t.value), 0)
  );

  readonly totalExpense = computed(() =>
    this.transactions()
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + Number(t.value), 0)
  );

  readonly balance = computed(() => this.totalIncome() - this.totalExpense());

  readonly expensesByCategory = computed(() => {
    const map = new Map<string, number>();
    const categories = this.categoryById();

    for (const t of this.transactions()) {
      if (t.type !== 'EXPENSE') continue;
      const name = categories.get(t.categoryId)?.name ?? 'Sem categoria';
      map.set(name, (map.get(name) ?? 0) + Number(t.value));
    }

    return Array.from(map.entries()).map(([name, total]) => ({ name, total }));
  });

  readonly sortedTransactions = computed(() =>
    [...this.transactions()].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.id - a.id
    )
  );

  loadAll(): void {
    this.loading.set(true);
    forkJoin({
      categories: this.categoryService.findVisible(),
      transactions: this.transactionService.findAll(),
      budgets: this.budgetService.findByPeriod(this.currentMonth, this.currentYear),
    }).subscribe({
      next: ({ categories, transactions, budgets }) => {
        this.categories.set(categories);
        this.transactions.set(transactions);
        this.budgets.set(budgets);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  refreshTransactions(): void {
    this.transactionService.findAll().subscribe((transactions) => this.transactions.set(transactions));
  }

  refreshBudgets(): void {
    this.budgetService
      .findByPeriod(this.currentMonth, this.currentYear)
      .subscribe((budgets) => this.budgets.set(budgets));
  }

  refreshCategories(): void {
    this.categoryService.findVisible().subscribe((categories) => this.categories.set(categories));
  }

  createTransaction(dto: TransactionRequest, onSuccess: () => void): void {
    this.transactionService.create(dto).subscribe(() => {
      this.refreshTransactions();
      this.refreshBudgets();
      onSuccess();
    });
  }

  updateTransaction(id: number, dto: TransactionRequest, onSuccess: () => void): void {
    this.transactionService.update(id, dto).subscribe(() => {
      this.refreshTransactions();
      this.refreshBudgets();
      onSuccess();
    });
  }

  deleteTransaction(id: number): void {
    this.transactionService.delete(id).subscribe(() => {
      this.refreshTransactions();
      this.refreshBudgets();
    });
  }

  createCategory(dto: CategoryRequest, onSuccess: () => void): void {
    this.categoryService.create(dto).subscribe(() => {
      this.refreshCategories();
      onSuccess();
    });
  }

  deleteCategory(id: number): void {
    this.categoryService.delete(id).subscribe(() => this.refreshCategories());
  }

  createBudget(dto: BudgetRequest, onSuccess: () => void): void {
    this.budgetService.create(dto).subscribe(() => {
      this.refreshBudgets();
      onSuccess();
    });
  }

  deleteBudget(id: number): void {
    this.budgetService.delete(id).subscribe(() => this.refreshBudgets());
  }
}
