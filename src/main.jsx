import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Debug from './Debug.jsx';
import './styles.css';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const root = document.getElementById('root');
if (!hasWebGL()) {
  root.innerHTML =
    '<p style="max-width:32rem;margin:20vh auto;padding:1rem;line-height:1.5">PULSE needs WebGL for its 3D scenes, and this browser has it turned off. Try another browser or enable hardware acceleration.</p>';
} else {
  const Page = new URLSearchParams(location.search).has('debug') ? Debug : App;
  createRoot(root).render(<Page />);
}
