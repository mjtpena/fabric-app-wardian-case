import type { ReactNode } from 'react';
import { mountApp } from '@x10/shared/runtime';
import {
  ClipboardList,
  FileText,
  FlaskConical,
  Info,
  Printer,
  Sprout,
  TrendingDown,
} from 'lucide-react';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons: Record<string, ReactNode> = {
  '/': <Sprout size={16} />,
  '/drill': <ClipboardList size={16} />,
  '/assay': <FlaskConical size={16} />,
  '/pathway': <TrendingDown size={16} />,
  '/disclosures': <FileText size={16} />,
  '/report': <Printer size={16} />,
  '/about': <Info size={16} />,
};

mountApp(
  {
    ...config,
    nav: config.nav.map((item) => ({ ...item, icon: icons[item.to] })),
  },
  <App />,
);
