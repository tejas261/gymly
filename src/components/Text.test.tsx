import { render } from '@testing-library/react-native';

import { Text } from './Text';

it('renders children with the body variant by default', async () => {
  const { getByText } = await render(<Text>Hello</Text>);
  expect(getByText('Hello')).toBeTruthy();
});

it('applies the title variant style', async () => {
  const { getByText } = await render(<Text variant="title">Big</Text>);
  expect(getByText('Big').props.style).toEqual(
    expect.arrayContaining([expect.objectContaining({ fontSize: 22 })]),
  );
});
