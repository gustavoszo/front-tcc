import { Component, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { FinanceStoreService } from '../../../../core/services/finance-store.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { Transaction } from '../../../../core/models/transaction.model';
import { TransactionEditDialogComponent } from '../transaction-edit-dialog/transaction-edit-dialog.component';

@Component({
  selector: 'app-transaction-history-dialog',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, MatDialogModule, MatIconModule, MatButtonModule],
  templateUrl: './transaction-history-dialog.component.html',
  styleUrl: './transaction-history-dialog.component.scss',
})
export class TransactionHistoryDialogComponent {
  private readonly dialog = inject(MatDialog);
  private readonly dialogRef = inject(MatDialogRef<TransactionHistoryDialogComponent>);
  readonly store = inject(FinanceStoreService);

  categoryName(categoryId: number): string {
    return this.store.categoryById().get(categoryId)?.name ?? 'Sem categoria';
  }

  edit(transaction: Transaction): void {
    this.dialog.open(TransactionEditDialogComponent, {
      data: transaction,
      width: '440px',
      maxWidth: '95vw',
    });
  }

  remove(id: number): void {
    this.dialog
      .open(ConfirmDialogComponent, {
        data: {
          title: 'Excluir transação',
          message: 'Tem certeza que deseja excluir esta transação?',
        },
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) this.store.deleteTransaction(id);
      });
  }

  close(): void {
    this.dialogRef.close();
  }
}
