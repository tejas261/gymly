import { render, fireEvent } from '@testing-library/react-native';

import { Button } from './Button';

it('calls onPress when tapped', async () => {
  const onPress = jest.fn();
  const { getByText } = await render(<Button title="Go" onPress={onPress} />);
  fireEvent.press(getByText('Go'));
  expect(onPress).toHaveBeenCalledTimes(1);
});

it('does not call onPress when disabled', async () => {
  const onPress = jest.fn();
  const { getByText } = await render(<Button title="Go" onPress={onPress} disabled />);
  fireEvent.press(getByText('Go'));
  expect(onPress).not.toHaveBeenCalled();
});
