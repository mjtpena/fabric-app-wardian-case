import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Wardian Case',
  scenes: [
    {
      id: 'step-1',
      say: ['A Victorian iron-and-glass Wardian case sits on a winter slate sill, stratifying Scope 1, 2, and 3 emissions beside a ghost pane of the base year.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await page.getByTestId('wardian-svg').waitFor();
      },
    },
    {
      id: 'step-2',
      say: ['Switch to the Data quality lens to see spend-based estimates clouding the upper Scope 3 canopy.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Data quality/ }));
      },
    },
    {
      id: 'step-3',
      say: ['The Today panel flags a 6.1 percent structural change awaiting base-year restatement and a decoupling warning where intensity fell while absolute emissions rose.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('button', { name: /Base-year restatement required/i }));
      },
    },
    {
      id: 'step-4',
      say: ['Open Pathway to compare Scope 1+2 market-based actuals against the 4.2 percent linear contraction allowance.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('link', { name: 'Pathway' }).first());
      },
    },
    {
      id: 'step-5',
      say: ['Open Core report for the printable annual summary, where monthly tonnes match the inventory list to the hundredth of a tonne.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('link', { name: 'Core report' }).first());
      },
    },
  ],
};
