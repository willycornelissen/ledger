/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TransactionForm } from '../src/components/TransactionForm';

const mockAddTransaction = vi.fn();
const mockUpdateTransaction = vi.fn();
const mockRemoveTransaction = vi.fn();

const mockCategories = [
  { id: 'cat-food', name: 'Alimentação', type: 'expense', icon: 'utensils', color: '#ef4444' },
  { id: 'cat-salary', name: 'Salário', type: 'income', icon: 'wallet', color: '#10b981' },
];

vi.mock('../src/context/FinanceContext', () => ({
  useFinance: () => ({
    categories: mockCategories,
    addTransaction: mockAddTransaction,
    updateTransaction: mockUpdateTransaction,
    removeTransaction: mockRemoveTransaction,
  }),
}));

describe('TransactionForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('changes button text to "Salvando Lançamento...", updates color, and prevents duplicate submissions', async () => {
    let resolveSave!: () => void;
    mockAddTransaction.mockImplementation(
      () => new Promise<void>((resolve) => {
        resolveSave = resolve;
      })
    );

    const onClose = vi.fn();
    render(<TransactionForm isOpen={true} onClose={onClose} />);

    const amountInput = screen.getByPlaceholderText('0,00');
    fireEvent.change(amountInput, { target: { value: '50,00' } });

    const submitButton = screen.getByRole('button', { name: /Salvar Lançamento/i }) as HTMLButtonElement;
    expect(submitButton.disabled).toBe(false);
    expect(submitButton.className).toContain('bg-blue-600');

    // First click submits the form
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockAddTransaction).toHaveBeenCalledTimes(1);
    });

    // Button should now show "Salvando Lançamento...", be disabled, and change color
    const savingButton = screen.getByRole('button', { name: /Salvando Lançamento\.\.\./i }) as HTMLButtonElement;
    expect(savingButton.disabled).toBe(true);
    expect(savingButton.className).toContain('bg-emerald-600');
    expect(savingButton.className).not.toContain('bg-blue-600');

    // Clicking again or submitting the form again while saving must not duplicate
    fireEvent.click(savingButton);
    const form = savingButton.closest('form');
    if (form) {
      fireEvent.submit(form);
    }
    expect(mockAddTransaction).toHaveBeenCalledTimes(1);

    // Resolve the save promise
    resolveSave();
    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
