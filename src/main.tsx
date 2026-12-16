import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { supabase } from './lib/supabase.ts';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>{supabase ? <App sb={supabase} /> : <p>환경변수(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)가 없습니다.</p>}</StrictMode>,
);
