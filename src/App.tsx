import { useKeyboard } from './hooks/useKeyboard';
import { AppShell } from './components/layout/AppShell';

function App() {
  useKeyboard();

  return <AppShell />;
}

export default App;
