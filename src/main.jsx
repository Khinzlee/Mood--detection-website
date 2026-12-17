import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import Debug from './Debug.jsx';
import './styles.css';

const Page = new URLSearchParams(location.search).has('debug') ? Debug : App;
createRoot(document.getElementById('root')).render(<Page />);
