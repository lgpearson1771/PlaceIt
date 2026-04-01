import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Modal } from '../Modal';

describe('Modal accessibility', () => {
  it('renders with role="dialog" and aria-modal="true"', () => {
    render(
      <Modal open onClose={vi.fn()} title="Test Modal">
        <p>Body</p>
      </Modal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('has aria-labelledby pointing to the title', () => {
    render(
      <Modal open onClose={vi.fn()} title="My Title">
        <p>Body</p>
      </Modal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-labelledby', 'modal-title');

    const title = document.getElementById('modal-title');
    expect(title).toBeInTheDocument();
    expect(title).toHaveTextContent('My Title');
  });

  it('moves focus into the modal on open', () => {
    render(
      <Modal open onClose={vi.fn()} title="Focus Test">
        <button>First</button>
        <button>Second</button>
      </Modal>
    );

    // The close button in the header is the first focusable element
    const closeBtn = screen.getByLabelText('Close dialog');
    expect(document.activeElement).toBe(closeBtn);
  });

  it('traps Tab within the modal', () => {
    render(
      <Modal open onClose={vi.fn()} title="Tab Trap">
        <button>Action A</button>
        <button>Action B</button>
      </Modal>
    );

    const closeBtn = screen.getByLabelText('Close dialog');
    const actionB = screen.getByText('Action B');

    // Focus should start on close button (first focusable)
    expect(document.activeElement).toBe(closeBtn);

    // Focus last element and press Tab — should wrap to first
    actionB.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);
  });

  it('traps Shift+Tab within the modal', () => {
    render(
      <Modal open onClose={vi.fn()} title="Shift Tab Trap">
        <button>Action A</button>
        <button>Action B</button>
      </Modal>
    );

    const closeBtn = screen.getByLabelText('Close dialog');
    const actionB = screen.getByText('Action B');

    // Focus first element and press Shift+Tab — should wrap to last
    closeBtn.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(actionB);
  });

  it('restores focus to trigger element on close', () => {
    const triggerBtn = document.createElement('button');
    triggerBtn.textContent = 'Open';
    document.body.appendChild(triggerBtn);
    triggerBtn.focus();

    const { rerender } = render(
      <Modal open onClose={vi.fn()} title="Restore Focus">
        <button>Inside</button>
      </Modal>
    );

    // Focus should have moved into the modal
    expect(document.activeElement).not.toBe(triggerBtn);

    // Close the modal
    rerender(
      <Modal open={false} onClose={vi.fn()} title="Restore Focus">
        <button>Inside</button>
      </Modal>
    );

    // Focus should return to the trigger
    expect(document.activeElement).toBe(triggerBtn);

    document.body.removeChild(triggerBtn);
  });

  it('close button has accessible label', () => {
    render(
      <Modal open onClose={vi.fn()} title="A11y Close">
        <p>content</p>
      </Modal>
    );

    expect(screen.getByLabelText('Close dialog')).toBeInTheDocument();
  });
});
