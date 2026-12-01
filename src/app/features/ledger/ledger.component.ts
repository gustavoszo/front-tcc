import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDialog } from '@angular/material/dialog';
import { FinanceStoreService } from '../../core/services/finance-store.service';
import { TransactionHistoryDialogComponent } from './components/transaction-history-dialog/transaction-history-dialog.component';
import { CategoryDialogComponent } from './components/category-dialog/category-dialog.component';
import { BudgetDialogComponent } from './components/budget-dialog/budget-dialog.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog/confirm-dialog.component';
import { Budget } from '../../core/models/budget.model';

@Component({
  selector: 'app-ledger',
  standalone: true,
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
  ],
  templateUrl: './ledger.component.html',
  styleUrl: './ledger.component.scss',
})
export class LedgerComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly dialog = inject(MatDialog);
  readonly store = inject(FinanceStoreService);

  readonly form = this.fb.nonNullable.group({
    categoryId: [null as number | null, Validators.required],
    description: ['', Validators.required],
    value: [null as number | null, [Validators.required, Validators.min(0.01)]],
  });

  ngOnInit(): void {
    this.store.loadAll();
  }

  submitTransaction(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { categoryId, description, value } = this.form.getRawValue();

    this.store.createTransaction(
      { categoryId: categoryId!, description, value: value! },
      () => this.form.reset({ categoryId: null, description: '', value: null })
    );
  }

  budgetProgress(currentSpent: number, limitValue: number): number {
    if (limitValue <= 0) return 0;
    return Math.min(100, Math.round((currentSpent / limitValue) * 100));
  }

  openHistory(): void {
    this.dialog.open(TransactionHistoryDialogComponent, { width: '560px', maxWidth: '95vw' });
  }

  openCategories(): void {
    this.dialog.open(CategoryDialogComponent, { width: '440px', maxWidth: '95vw' });
  }

  openNewBudget(): void {
    this.dialog.open(BudgetDialogComponent, { width: '420px', maxWidth: '95vw' });
  }

  removeBudget(budget: Budget): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Excluir orçamento',
          message: `Tem certeza que deseja excluir o orçamento de "${budget.categoryName}"?`,
          confirmLabel: 'Excluir',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.store.deleteBudget(budget.id);
      });
  }
}
