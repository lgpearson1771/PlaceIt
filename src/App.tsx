import { useKeyboard } from './hooks/useKeyboard';
import { useAutoSave } from './hooks/useAutoSave';
import { AppShell } from './components/layout/AppShell';

function App() {
  useKeyboard();
  useAutoSave();

  return <AppShell />;
}

export default App;
