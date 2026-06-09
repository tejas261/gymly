import 'react-native-safe-area-context/jest/mock';

import { NavigationContainer } from '@react-navigation/native';
import { render } from '@testing-library/react-native';

import { RootTabs } from './RootTabs';

function renderNav() {
  return render(
    <NavigationContainer>
      <RootTabs />
    </NavigationContainer>,
  );
}

it('shows the Home screen content by default', async () => {
  const { getAllByText } = await renderNav();
  // "Home" appears as the active tab label AND the screen title.
  expect(getAllByText('Home').length).toBeGreaterThanOrEqual(1);
});

it('registers all five tab labels', async () => {
  const { getAllByText } = await renderNav();
  ['Home', 'Partners', 'Train', 'Eat', 'Profile'].forEach((label) => {
    expect(getAllByText(label).length).toBeGreaterThanOrEqual(1);
  });
});
