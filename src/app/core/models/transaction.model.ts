export type TransactionType = 'INCOME' | 'EXPENSE';

export interface Transaction {
  id: number;
  userId: number;
  categoryId: number;
  description: string;
  value: number;
  type: TransactionType;
  date: string; // ISO (yyyy-MM-dd), atribuída pelo servidor
}

export interface TransactionRequest {
  categoryId: number;
  description: string;
  value: number;
  date?: string; // opcional (yyyy-MM-dd); sem data, o servidor usa hoje
}
