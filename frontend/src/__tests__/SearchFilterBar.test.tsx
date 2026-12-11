import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchFilterBar } from '../components/SearchFilterBar';

describe('SearchFilterBar', () => {
  it('calls onChange when inputs change and submits search/reset actions', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSearch = vi.fn();
    const onReset = vi.fn();

    render(
      <SearchFilterBar
        filters={{ name: '', venue: '', category: '' }}
        onChange={onChange}
        onSearch={onSearch}
        onReset={onReset}
      />
    );

    await user.type(screen.getByLabelText(/event name/i), 'Jazz');
    expect(onChange).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /search & filter/i }));
    expect(onSearch).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
