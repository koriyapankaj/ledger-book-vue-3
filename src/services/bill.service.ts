import { api } from './api';
import type { Transaction } from './transaction.service';

export interface BillTotal {
  days: number;
  quantity: number;
  amount: number;
}

export interface BillAccount {
  id: number;
  name: string;
  /** What is counted: litre, copy, piece */
  unit: string;
  category_id: number | null;
  category: { id: number; name: string } | null;
  notes: string | null;
  is_active: boolean;
  /** Rupees for one unit, today */
  rate: number;
  /** Oldest first; the first one counts from the start */
  rates: { rate: number; effective_from: string | null }[];
  due: number;
  due_days: number;
  due_months: (BillTotal & { month: string })[];
}

export interface BillEntry {
  id: number;
  entry_date: string;
  quantity: number;
  rate: number;
  amount: number;
  note: string | null;
  transaction_id: number | null;
  /** Date of the payment, empty while the day is due */
  paid_on: string | null;
}

export interface BillSettlement extends BillTotal {
  up_to: string;
  from: string | null;
  to: string | null;
  rates: (BillTotal & { rate: number })[];
}

export interface BillAccountFormData {
  name: string;
  category_id: number;
  unit: string;
  notes: string | null;
}

export interface BillEntryFormData {
  entry_date: string;
  quantity: number;
  note: string | null;
}

export interface SettleBillData {
  account_id: number;
  up_to: string;
  payment_date: string;
  /** The total the user saw; the server refuses if it changed meanwhile */
  expected_amount: number;
}

type Saved = { message: string; bill_account: BillAccount };

export const billService = {
  async getAll(params?: { active_only?: boolean }) {
    const { data } = await api.get<{ bill_accounts: BillAccount[]; total_due: number }>('/bill-accounts', { params });
    return data;
  },

  async getById(id: number) {
    const { data } = await api.get<{ bill_account: BillAccount }>(`/bill-accounts/${id}`);
    return data;
  },

  async create(billData: BillAccountFormData & { rate: number }) {
    const { data } = await api.post<Saved>('/bill-accounts', billData);
    return data;
  },

  async update(id: number, billData: Partial<BillAccountFormData & { is_active: boolean }>) {
    const { data } = await api.put<Saved>(`/bill-accounts/${id}`, billData);
    return data;
  },

  async delete(id: number) {
    const { data } = await api.delete<{ message: string }>(`/bill-accounts/${id}`);
    return data;
  },

  /** Without a date it corrects the rate from the start. */
  async setRate(id: number, rate: number, effectiveFrom: string | null) {
    const { data } = await api.post<Saved & { changed_days: number }>(`/bill-accounts/${id}/rates`, {
      rate,
      effective_from: effectiveFrom,
    });
    return data;
  },

  async getEntries(id: number, month: string) {
    const { data } = await api.get<{ month: string; entries: BillEntry[]; total: BillTotal }>(
      `/bill-accounts/${id}/entries`,
      { params: { month } }
    );
    return data;
  },

  async addEntry(id: number, entryData: BillEntryFormData) {
    const { data } = await api.post<{ message: string; entry: BillEntry }>(`/bill-accounts/${id}/entries`, entryData);
    return data;
  },

  async updateEntry(entryId: number, entryData: BillEntryFormData) {
    const { data } = await api.put<{ message: string; entry: BillEntry }>(`/bill-entries/${entryId}`, entryData);
    return data;
  },

  async deleteEntry(entryId: number) {
    const { data } = await api.delete<{ message: string }>(`/bill-entries/${entryId}`);
    return data;
  },

  /** What settling would pay. Without a day the server picks the end of last month. */
  async getSettlement(id: number, upTo?: string) {
    const { data } = await api.get<{ settlement: BillSettlement }>(`/bill-accounts/${id}/settlement`, {
      params: { up_to: upTo },
    });
    return data;
  },

  async settle(id: number, settleData: SettleBillData) {
    const { data } = await api.post<Saved & { transaction: Transaction }>(`/bill-accounts/${id}/settle`, settleData);
    return data;
  },
};
