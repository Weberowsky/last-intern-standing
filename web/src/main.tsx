import '@fontsource/b612/latin-400.css';
import '@fontsource/b612/latin-700.css';
import './style.css';
import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';

/** If the page itself breaks, it breaks in character. */
class Building extends Component<{ children: ReactNode }, { fell: boolean }> {
  state = { fell: false };
  static getDerivedStateFromError() { return { fell: true }; }
  render() {
    if (!this.state.fell) return this.props.children;
    return (
      <div className="fell" role="alert">
        <h1>Something fell, and it was not an intern.</h1>
        <p>The building is being put back up. Everybody is fine. The mattress was not even involved.</p>
        <button className="big" onClick={() => location.reload()}>Rebuild the office</button>
      </div>
    );
  }
}
createRoot(document.getElementById('root')!).render(<Building><App /></Building>);
